using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Windows.Forms;

/// <summary>
/// Temporary Windows Biometric Framework (WinBio / Windows Hello) capture helper
/// for testing the WIS Kiosk using a laptop's built-in fingerprint sensor when
/// a physical ZKTeco ZK9500 reader is not attached.
///
/// Protocol on stdin/stderr matches ZK9500Capture.exe:
///   stderr: CONNECTED, READY, CAPTURED:n, RELEASED:n, MISMATCH:n, MERGING,
///           TEMPLATE:len + raw bytes, MATCHED:fid:score, NO_MATCH, ERROR:b64
///   stdin:  int32 count, followed by count x [int32 len][bytes], then optional "CANCEL\n"
/// </summary>
internal static class WinBioCapture
{
    private const uint WINBIO_TYPE_FINGERPRINT = 0x00000008;
    private const uint WINBIO_POOL_SYSTEM = 0x00000001;
    private const uint WINBIO_FLAG_DEFAULT = 0x00000000;
    private const uint WINBIO_ID_TYPE_SID = 3;
    private const byte WINBIO_SUBTYPE_ANY = 0xFF;

    private const uint WINBIO_E_CANCELED = 0x80098002;
    private const uint WINBIO_E_NO_MATCH = 0x80098005;
    private const uint WINBIO_E_BAD_CAPTURE = 0x80098008;
    private const uint WINBIO_E_UNKNOWN_ID = 0x8009800A;

    private const int SW_RESTORE = 9;
    private const int WS_EX_TOOLWINDOW = 0x00000080;

    private static readonly byte[] MagicPrefix = Encoding.ASCII.GetBytes("WINBIO-TEMP-v1:");
    private static volatile bool CancelRequested;
    private static uint ActiveSessionHandle;
    private static volatile HiddenFocusForm ActiveForm;

    [StructLayout(LayoutKind.Sequential)]
    private struct WINBIO_IDENTITY
    {
        public uint Type;
        [MarshalAs(UnmanagedType.ByValArray, SizeConst = 72)]
        public byte[] Value;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct WINBIO_UNIT_SCHEMA
    {
        public uint UnitId;
        public uint PoolType;
        public uint BiometricFactor;
        public uint SensorSubType;
        public uint Capabilities;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string DeviceInstanceId;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string Description;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string Manufacturer;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string Model;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string SerialNumber;
        public uint FirmwareMajor;
        public uint FirmwareMinor;
    }

    [DllImport("winbio.dll")]
    private static extern uint WinBioEnumBiometricUnits(
        uint factor, out IntPtr unitSchemaArray, out UIntPtr unitCount);

    [DllImport("winbio.dll")]
    private static extern uint WinBioOpenSession(
        uint factor, uint poolType, uint flags,
        IntPtr unitArray, UIntPtr unitCount, IntPtr databaseId,
        out uint sessionHandle);

    [DllImport("winbio.dll")]
    private static extern uint WinBioCloseSession(uint sessionHandle);

    [DllImport("winbio.dll")]
    private static extern uint WinBioCancel(uint sessionHandle);

    [DllImport("winbio.dll")]
    private static extern uint WinBioEnumEnrollments(
        uint sessionHandle, uint unitId, ref WINBIO_IDENTITY identity,
        out IntPtr subFactorArray, out UIntPtr subFactorCount);

    [DllImport("winbio.dll")]
    private static extern uint WinBioVerify(
        uint sessionHandle,
        ref WINBIO_IDENTITY identity,
        byte subFactor,
        out uint unitId,
        [MarshalAs(UnmanagedType.U1)] out bool match,
        out uint rejectDetail);

    [DllImport("winbio.dll")]
    private static extern uint WinBioFree(IntPtr address);

    [DllImport("user32.dll")]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

    [DllImport("kernel32.dll")]
    private static extern uint GetCurrentThreadId();

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SetForegroundWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool BringWindowToTop(IntPtr hWnd);

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [StructLayout(LayoutKind.Sequential)]
    private struct LASTINPUTINFO
    {
        public uint cbSize;
        public uint dwTime;
    }

    [DllImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);

    private static bool IsKioskProcessWindow(IntPtr hWnd)
    {
        if (hWnd == IntPtr.Zero) return false;
        try
        {
            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);
            if (pid == 0) return false;
            using (var proc = Process.GetProcessById((int)pid))
            {
                string name = proc.ProcessName;
                return name.Equals("wis-kiosk", StringComparison.OrdinalIgnoreCase)
                    || name.Equals("WinBioCapture", StringComparison.OrdinalIgnoreCase)
                    || name.Equals("msedge", StringComparison.OrdinalIgnoreCase)
                    || name.Equals("chrome", StringComparison.OrdinalIgnoreCase);
            }
        }
        catch
        {
            return false;
        }
    }

    private static long GetIdleMilliseconds()
    {
        var lii = new LASTINPUTINFO { cbSize = (uint)Marshal.SizeOf(typeof(LASTINPUTINFO)) };
        if (!GetLastInputInfo(ref lii)) return 0;
        unchecked
        {
            uint elapsed = (uint)Environment.TickCount - lii.dwTime;
            return elapsed;
        }
    }

    private static void ForceForeground(IntPtr hWnd)
    {
        if (hWnd == IntPtr.Zero) return;
        try
        {
            ShowWindow(hWnd, SW_RESTORE);
            IntPtr fg = GetForegroundWindow();
            uint fgPid;
            uint fgThread = fg != IntPtr.Zero ? GetWindowThreadProcessId(fg, out fgPid) : 0;
            uint curThread = GetCurrentThreadId();
            bool attached = false;
            try
            {
                if (fgThread != 0 && fgThread != curThread)
                {
                    attached = AttachThreadInput(curThread, fgThread, true);
                }
                BringWindowToTop(hWnd);
                SetForegroundWindow(hWnd);
            }
            finally
            {
                if (attached)
                {
                    AttachThreadInput(curThread, fgThread, false);
                }
            }
        }
        catch
        {
            // Best-effort foreground activation; focus timer prompts user if Windows blocks it.
        }
    }

    private sealed class HiddenFocusForm : Form
    {
        private readonly System.Windows.Forms.Timer focusRetryTimer;
        private readonly bool identify;
        private readonly Action startWorker;
        private int focusAttempts;
        private bool workerStarted;
        private bool allowClose;

        public HiddenFocusForm(bool identify, Action startWorker)
        {
            this.identify = identify;
            this.startWorker = startWorker;

            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            Location = new Point(0, 0);
            Size = new Size(1, 1);
            MinimumSize = new Size(1, 1);
            MaximumSize = new Size(1, 1);
            Opacity = 0.01;
            TopMost = true;

            focusRetryTimer = new System.Windows.Forms.Timer { Interval = identify ? 500 : 150 };
            focusRetryTimer.Tick += (s, e) =>
            {
                if (IsDisposed || !IsHandleCreated)
                {
                    focusRetryTimer.Stop();
                    return;
                }
                if (identify)
                {
                    IntPtr fg = GetForegroundWindow();
                    if (fg != Handle && IsKioskProcessWindow(fg) && GetIdleMilliseconds() >= 800)
                    {
                        ForceForeground(Handle);
                        Activate();
                    }
                    return;
                }
                focusAttempts++;
                if (GetForegroundWindow() == Handle || focusAttempts >= 3)
                {
                    focusRetryTimer.Stop();
                    return;
                }
                ForceForeground(Handle);
                Activate();
            };
        }

        protected override CreateParams CreateParams
        {
            get
            {
                CreateParams cp = base.CreateParams;
                cp.ExStyle |= WS_EX_TOOLWINDOW;
                return cp;
            }
        }

        public void CloseFromWorker()
        {
            if (IsDisposed || !IsHandleCreated) return;
            try
            {
                BeginInvoke(new Action(() =>
                {
                    allowClose = true;
                    focusRetryTimer.Stop();
                    Close();
                }));
            }
            catch
            {
                // Form may already be disposed.
            }
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            if (!identify || IsKioskProcessWindow(GetForegroundWindow()))
            {
                ForceForeground(Handle);
                Activate();
            }
            if (identify || GetForegroundWindow() != Handle)
            {
                focusRetryTimer.Start();
            }
            if (!workerStarted)
            {
                workerStarted = true;
                startWorker();
            }
        }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            focusRetryTimer.Stop();
            if (!allowClose && !CancelRequested)
            {
                CancelRequested = true;
                uint h = ActiveSessionHandle;
                if (h != 0)
                {
                    try { WinBioCancel(h); } catch { }
                }
            }
            base.OnFormClosing(e);
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                focusRetryTimer.Dispose();
            }
            base.Dispose(disposing);
        }
    }

    private static void EmitLine(string line)
    {
        byte[] bytes = Encoding.UTF8.GetBytes(line + "\n");
        Stream stderr = Console.OpenStandardError();
        stderr.Write(bytes, 0, bytes.Length);
        stderr.Flush();
    }

    private static void EmitError(string message)
    {
        string b64 = Convert.ToBase64String(Encoding.UTF8.GetBytes(message));
        EmitLine("ERROR:" + b64);
    }

    private static WINBIO_IDENTITY BuildCurrentUserIdentity()
    {
        var sid = WindowsIdentity.GetCurrent().User;
        if (sid == null)
        {
            throw new InvalidOperationException("Unable to read current Windows user SID.");
        }
        byte[] sidBytes = new byte[sid.BinaryLength];
        sid.GetBinaryForm(sidBytes, 0);
        if (sidBytes.Length > 68)
        {
            throw new InvalidOperationException("Windows user SID exceeds WINBIO_IDENTITY buffer.");
        }
        var identity = new WINBIO_IDENTITY
        {
            Type = WINBIO_ID_TYPE_SID,
            Value = new byte[72],
        };
        BitConverter.GetBytes((uint)sidBytes.Length).CopyTo(identity.Value, 0);
        Array.Copy(sidBytes, 0, identity.Value, 4, sidBytes.Length);
        return identity;
    }

    private static bool StartsWithMagic(byte[] buffer)
    {
        if (buffer == null || buffer.Length < MagicPrefix.Length) return false;
        for (int i = 0; i < MagicPrefix.Length; i++)
        {
            if (buffer[i] != MagicPrefix[i]) return false;
        }
        return true;
    }

    private static bool ReadExact(Stream stream, byte[] buffer, int count)
    {
        int offset = 0;
        while (offset < count)
        {
            int read = stream.Read(buffer, offset, count - offset);
            if (read <= 0) return false;
            offset += read;
        }
        return true;
    }

    private static int ReadCatalogue(Stream stdin, out int totalCount)
    {
        totalCount = 0;
        byte[] intBuf = new byte[4];
        if (!ReadExact(stdin, intBuf, 4))
        {
            throw new IOException("Fingerprint index stream closed unexpectedly.");
        }
        totalCount = BitConverter.ToInt32(intBuf, 0);
        if (totalCount < 0 || totalCount > 100000)
        {
            throw new InvalidDataException("Invalid fingerprint index count.");
        }

        int lastWinBioFid = 0;
        for (int i = 1; i <= totalCount; i++)
        {
            if (!ReadExact(stdin, intBuf, 4))
            {
                throw new IOException("Incomplete fingerprint index entry header.");
            }
            int len = BitConverter.ToInt32(intBuf, 0);
            if (len < 0 || len > 8192)
            {
                throw new InvalidDataException("Invalid fingerprint template length in index.");
            }
            byte[] tpl = new byte[len];
            try
            {
                if (len > 0 && !ReadExact(stdin, tpl, len))
                {
                    throw new IOException("Incomplete fingerprint index entry bytes.");
                }
                if (StartsWithMagic(tpl))
                {
                    lastWinBioFid = i;
                }
            }
            finally
            {
                Array.Clear(tpl, 0, tpl.Length);
            }
        }
        return lastWinBioFid;
    }

    private static void StartCancelWatcher(Stream stdin)
    {
        var watcher = new Thread(() =>
        {
            try
            {
                using (var reader = new StreamReader(stdin, Encoding.UTF8, false, 256, true))
                {
                    string line;
                    while ((line = reader.ReadLine()) != null)
                    {
                        if (line.Trim().Equals("CANCEL", StringComparison.OrdinalIgnoreCase))
                        {
                            CancelRequested = true;
                            uint h = ActiveSessionHandle;
                            if (h != 0) WinBioCancel(h);
                            var form = ActiveForm;
                            if (form != null) form.CloseFromWorker();
                            break;
                        }
                    }
                }
            }
            catch
            {
                // Ignore stream close errors during shutdown.
            }
        });
        watcher.IsBackground = true;
        watcher.Start();
    }

    private static bool SleepWithCancel(int milliseconds)
    {
        int elapsed = 0;
        while (elapsed < milliseconds)
        {
            if (CancelRequested) return true;
            Thread.Sleep(50);
            elapsed += 50;
        }
        return CancelRequested;
    }

    private static int RunDiagnose()
    {
        IntPtr unitPtr;
        UIntPtr unitCount;
        uint hr = WinBioEnumBiometricUnits(WINBIO_TYPE_FINGERPRINT, out unitPtr, out unitCount);
        if (hr != 0 || unitCount.ToUInt64() == 0)
        {
            Console.Error.WriteLine("No Windows Biometric fingerprint sensor detected (hr=0x" + hr.ToString("X8") + ").");
            return 1;
        }

        uint firstUnitId = 0;
        string desc = "";
        string mfg = "";
        try
        {
            var schema = (WINBIO_UNIT_SCHEMA)Marshal.PtrToStructure(unitPtr, typeof(WINBIO_UNIT_SCHEMA));
            firstUnitId = schema.UnitId;
            desc = schema.Description;
            mfg = schema.Manufacturer;
        }
        finally
        {
            WinBioFree(unitPtr);
        }

        uint session;
        hr = WinBioOpenSession(
            WINBIO_TYPE_FINGERPRINT, WINBIO_POOL_SYSTEM, WINBIO_FLAG_DEFAULT,
            IntPtr.Zero, UIntPtr.Zero, new IntPtr(1), out session);
        if (hr != 0)
        {
            Console.Error.WriteLine("Failed to open Windows Biometric session (hr=0x" + hr.ToString("X8") + ").");
            return 1;
        }

        try
        {
            var identity = BuildCurrentUserIdentity();
            IntPtr subPtr;
            UIntPtr subCount;
            uint hr2 = WinBioEnumEnrollments(session, firstUnitId, ref identity, out subPtr, out subCount);
            ulong enrolled = (hr2 == 0) ? subCount.ToUInt64() : 0;
            if (hr2 == 0 && subPtr != IntPtr.Zero) WinBioFree(subPtr);

            Console.WriteLine("DEVICE_COUNT:" + unitCount.ToUInt64());
            Console.WriteLine("SENSOR:" + mfg + " - " + desc);
            Console.WriteLine("ENROLLED_FINGERS:" + enrolled);
            Console.WriteLine("DIAG_OK:WinBio");
            return enrolled > 0 ? 0 : 1;
        }
        finally
        {
            WinBioCloseSession(session);
        }
    }

    private static int RunCaptureLoop(
        uint session,
        WINBIO_IDENTITY identity,
        bool identify,
        int targetFid)
    {
        EmitLine("READY");

        if (identify)
        {
            while (!CancelRequested)
            {
                uint unitId;
                bool match;
                uint rejectDetail;
                uint hr = WinBioVerify(session, ref identity, WINBIO_SUBTYPE_ANY, out unitId, out match, out rejectDetail);

                if (CancelRequested || hr == WINBIO_E_CANCELED)
                {
                    return 2;
                }

                if (hr == WINBIO_E_BAD_CAPTURE)
                {
                    continue;
                }

                if (hr == 0 && match)
                {
                    if (targetFid >= 1)
                    {
                        EmitLine("MATCHED:" + targetFid + ":100");
                        return 0;
                    }
                    EmitLine("NO_MATCH");
                    return 3;
                }

                if (hr == WINBIO_E_NO_MATCH || hr == WINBIO_E_UNKNOWN_ID || !match)
                {
                    EmitLine("NO_MATCH");
                    return 3;
                }

                EmitError("Built-in fingerprint verification failed (0x" + hr.ToString("X8") + ").");
                return 1;
            }
            return 2;
        }
        else
        {
            int captured = 0;
            while (captured < 3 && !CancelRequested)
            {
                uint unitId;
                bool match;
                uint rejectDetail;
                uint hr = WinBioVerify(session, ref identity, WINBIO_SUBTYPE_ANY, out unitId, out match, out rejectDetail);

                if (CancelRequested || hr == WINBIO_E_CANCELED)
                {
                    return 2;
                }

                if (hr == WINBIO_E_BAD_CAPTURE)
                {
                    EmitLine("MISMATCH:" + captured);
                    if (SleepWithCancel(900)) return 2;
                    EmitLine("RELEASED:" + captured);
                    continue;
                }

                if (hr == 0 && match)
                {
                    captured++;
                    EmitLine("CAPTURED:" + captured);
                    if (captured < 3)
                    {
                        if (SleepWithCancel(1000)) return 2;
                        EmitLine("RELEASED:" + captured);
                    }
                    continue;
                }

                if (hr == WINBIO_E_NO_MATCH || hr == WINBIO_E_UNKNOWN_ID || !match)
                {
                    EmitLine("MISMATCH:" + captured);
                    if (SleepWithCancel(900)) return 2;
                    EmitLine("RELEASED:" + captured);
                    continue;
                }

                EmitError("Built-in fingerprint capture failed (0x" + hr.ToString("X8") + ").");
                return 1;
            }

            if (CancelRequested) return 2;

            EmitLine("MERGING");
            byte[] template = new byte[MagicPrefix.Length + 32];
            try
            {
                Array.Copy(MagicPrefix, 0, template, 0, MagicPrefix.Length);
                using (var rng = new RNGCryptoServiceProvider())
                {
                    byte[] rand = new byte[32];
                    rng.GetBytes(rand);
                    Array.Copy(rand, 0, template, MagicPrefix.Length, rand.Length);
                    Array.Clear(rand, 0, rand.Length);
                }

                Stream stderr = Console.OpenStandardError();
                byte[] header = Encoding.UTF8.GetBytes("TEMPLATE:" + template.Length + "\n");
                stderr.Write(header, 0, header.Length);
                stderr.Write(template, 0, template.Length);
                stderr.Flush();
            }
            finally
            {
                Array.Clear(template, 0, template.Length);
            }

            return 0;
        }
    }

    [STAThread]
    private static int Main(string[] args)
    {
        bool diagnose = false;
        bool identify = false;
        foreach (string arg in args)
        {
            if (arg == "--diagnose") diagnose = true;
            if (arg == "--identify") identify = true;
        }

        if (diagnose)
        {
            return RunDiagnose();
        }

        uint session = 0;
        int exitCode = 1;
        IntPtr previousForeground = IntPtr.Zero;
        try
        {
            IntPtr unitPtr;
            UIntPtr unitCount;
            uint hrUnits = WinBioEnumBiometricUnits(WINBIO_TYPE_FINGERPRINT, out unitPtr, out unitCount);
            if (hrUnits != 0 || unitCount.ToUInt64() == 0)
            {
                EmitError("Built-in fingerprint sensor not found. Ensure Windows Biometric Service is enabled.");
                return 1;
            }
            uint firstUnitId;
            try
            {
                var schema = (WINBIO_UNIT_SCHEMA)Marshal.PtrToStructure(unitPtr, typeof(WINBIO_UNIT_SCHEMA));
                firstUnitId = schema.UnitId;
            }
            finally
            {
                WinBioFree(unitPtr);
            }

            uint hrOpen = WinBioOpenSession(
                WINBIO_TYPE_FINGERPRINT, WINBIO_POOL_SYSTEM, WINBIO_FLAG_DEFAULT,
                IntPtr.Zero, UIntPtr.Zero, new IntPtr(1), out session);
            if (hrOpen != 0)
            {
                EmitError("Could not open built-in fingerprint sensor session (0x" + hrOpen.ToString("X8") + ").");
                return 1;
            }
            ActiveSessionHandle = session;

            var identity = BuildCurrentUserIdentity();
            IntPtr subPtr;
            UIntPtr subCount;
            uint hrEnroll = WinBioEnumEnrollments(session, firstUnitId, ref identity, out subPtr, out subCount);
            ulong enrolledCount = (hrEnroll == 0) ? subCount.ToUInt64() : 0;
            if (hrEnroll == 0 && subPtr != IntPtr.Zero) WinBioFree(subPtr);

            if (enrolledCount == 0)
            {
                EmitError("No Windows Hello fingerprint is enrolled on this laptop. Enroll a finger in Windows Settings > Sign-in options first.");
                return 1;
            }

            EmitLine("CONNECTED");

            Stream stdin = Console.OpenStandardInput();
            int totalTemplates;
            int lastWinBioFid = ReadCatalogue(stdin, out totalTemplates);
            int targetFid = (lastWinBioFid >= 1) ? lastWinBioFid : (totalTemplates >= 1 ? totalTemplates : 0);
            StartCancelWatcher(stdin);

            if (CancelRequested) return 2;

            previousForeground = GetForegroundWindow();
            bool shouldRestoreFocus = false;

            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            HiddenFocusForm form = null;
            form = new HiddenFocusForm(identify, () =>
            {
                var worker = new Thread(() =>
                {
                    try
                    {
                        exitCode = RunCaptureLoop(session, identity, identify, targetFid);
                    }
                    catch (Exception ex)
                    {
                        if (CancelRequested)
                        {
                            exitCode = 2;
                        }
                        else
                        {
                            EmitError(ex.Message);
                            exitCode = 1;
                        }
                    }
                    finally
                    {
                        try { Console.OpenStandardError().Flush(); } catch { }
                        shouldRestoreFocus = form != null && !form.IsDisposed && form.IsHandleCreated
                            && GetForegroundWindow() == form.Handle;
                        form.CloseFromWorker();
                    }
                });
                worker.IsBackground = true;
                worker.Start();
            });

            ActiveForm = form;
            Application.Run(form);
            ActiveForm = null;

            if (previousForeground != IntPtr.Zero && (shouldRestoreFocus || GetForegroundWindow() == IntPtr.Zero))
            {
                ForceForeground(previousForeground);
                previousForeground = IntPtr.Zero;
            }

            return CancelRequested && exitCode == 1 ? 2 : exitCode;
        }
        catch (Exception ex)
        {
            if (CancelRequested) return 2;
            EmitError(ex.Message);
            return 1;
        }
        finally
        {
            ActiveForm = null;
            ActiveSessionHandle = 0;
            if (session != 0)
            {
                try { WinBioCloseSession(session); } catch { }
            }
            if (previousForeground != IntPtr.Zero && GetForegroundWindow() == IntPtr.Zero)
            {
                ForceForeground(previousForeground);
            }
        }
    }
}
