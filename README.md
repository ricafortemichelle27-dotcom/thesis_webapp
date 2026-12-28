# Westmead International School — Biometric Event Attendance Kiosk & Admin System

A modularized biometric event registration, attendance monitoring, and certificate delivery platform featuring:

- **Backend API (`backend/`)**: Node.js + Express + MySQL central server handling authentication, event approval workflows, live SSE updates, kiosk synchronization, SMTP email delivery (login alerts, event approval/decline notices, registration confirmations, and personalized PDF certificates).
- **Admin Portal (`admin/`)**: React + Vite web app for System Admins and Event Admins.
- **Kiosk UI & Desktop App (`kiosk/`, `kiosk/src-tauri/`)**: React + Vite touch kiosk UI packaged as a native **Rust + Tauri v2 + Edge WebView2** Windows desktop application (no Electron).
- **Local Kiosk Bridge & Encrypted Store (`kiosk-local/`)**: Loopback Node.js bridge communicating with the ZKTeco **ZK9500** USB fingerprint reader, encrypting biometric templates locally with AES-256-GCM + Windows DPAPI inside a dedicated local MySQL database, and syncing non-biometric student/attendance operations to the central backend.
- **Shared Contract (`shared/`)**: Outbound sync protocol validation and academic eligibility matching shared between `backend/` and `kiosk-local/`.

## Default Ports

| Service | Default Address |
| --- | --- |
| Central MySQL (`thesis_db`) | `127.0.0.1:3306` (or custom `DB_PORT`, e.g. `3307`) |
| Local Kiosk MySQL (`kiosk_local_db`) | `127.0.0.1:3306` (or custom `KIOSK_DB_PORT`, e.g. `3307`) |
| Backend API | `http://0.0.0.0:5000` |
| Admin Web App | `http://localhost:5173` |
| Kiosk Web UI | `http://localhost:5174` |
| Local Fingerprint Bridge | `http://127.0.0.1:5182` (loopback only) |

## Prerequisites

- **Windows 10/11 (64-bit)**
- **Node.js 24.x** (`kiosk-local` specifies `>=24.15.0 <25`)
- **MySQL 8.0.16+** with InnoDB and strict SQL mode
- **Microsoft Edge WebView2 Runtime** (required for the Tauri desktop kiosk app)
- **ZKTeco ZK9500 hardware & drivers**:
  - Windows USB driver (`zkusbdevices.inf` / `libusb0.sys`)
  - x86 ZKFinger SDK / `libzkfpcsharp.dll` (installed with **ZK9500 Fingerprint Manager** by default, or supply `ZK_SDK_WRAPPER_PATH`)
  - .NET Framework C# compiler (`csc.exe` v3.5 or v4.0.30319)
- **Rust toolchain** (only needed to rebuild `wis-kiosk.exe` from source):
  - `rustup` + `cargo` (MSVC toolchain, or `x86_64-pc-windows-gnu` with portable `llvm-mingw` at `%USERPROFILE%\.local\llvm-mingw`)

---

## 1. Clone and Install Dependencies

```powershell
git clone https://github.com/ricafortemichelle27-dotcom/thesis_webapp.git
cd thesis_webapp

npm --prefix backend install
npm --prefix admin install
npm --prefix kiosk install
npm --prefix kiosk-local ci
```

## 2. Configure Environment Files

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in your real values (never commit `.env` files):

```powershell
Copy-Item backend\.env.example backend\.env
```

Required / supported variables:

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` — Central MySQL connection (`thesis_db`).
- `PORT`, `NODE_ENV`, `FRONTEND_URL` — Server port (`5000`) and Admin origin (`http://localhost:5173`).
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` — SMTP credentials for login alerts, event notifications, registration confirmations, and certificate delivery.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Optional cloud storage for event media and PDF templates.
- `KIOSK_SYNC_TOKEN` — Random token (at least 32 characters) matching `kiosk-local`'s `KIOSK_SYNC_TOKEN`.
- `APP_TIMEZONE` — Calendar timezone for event schedules (e.g., `Asia/Manila`).
- `CERTIFICATE_NAME_Y_RATIO` — Optional vertical position (`0.1`–`0.9`, default `0.5`) for stamping student names onto non-form PDF certificate templates.

### Admin (`admin/.env`)

Copy `admin/.env.example` to `admin/.env`:

```powershell
Copy-Item admin\.env.example admin\.env
```

Set `VITE_API_URL=http://localhost:5000` (or the backend LAN IP when opening Admin from another device).

### Local Kiosk Store (`%LOCALAPPDATA%\ThesisKiosk\mysql.env`)

Copy `kiosk-local/.env.example` to `%LOCALAPPDATA%\ThesisKiosk\mysql.env` (kept outside Git/OneDrive) and set:

- `KIOSK_DB_HOST=127.0.0.1`
- `KIOSK_DB_PORT` (e.g., `3306` or `3307`)
- `KIOSK_DB_NAME=kiosk_local_db`
- `KIOSK_DB_USER=kiosk_local_app` and a unique `KIOSK_DB_PASSWORD`
- `KIOSK_BRIDGE_PORT=5182`
- `KIOSK_UI_ORIGINS=http://localhost:5174,http://127.0.0.1:5174` (Tauri origins `http://tauri.localhost` and `https://tauri.localhost` are automatically allowed)
- `KIOSK_BACKEND_ORIGIN` (e.g., `http://127.0.0.1:5000` for local dev or HTTPS in production)
- `KIOSK_SYNC_TOKEN` (must match `backend/.env`)

See [kiosk-local/README.md](kiosk-local/README.md) for full DPAPI encryption and offline sync details.

## 3. Provision MySQL Databases

1. **Central database (`thesis_db`)**: Ensure `thesis_db` exists and apply the kiosk sync migration:
   ```powershell
   mysql -u <admin_user> -p thesis_db < backend/migrations/001-kiosk-sync.sql
   ```
2. **Local kiosk database (`kiosk_local_db`)**: Replace the placeholder password in `kiosk-local/setup/local-mysql.sql` and run it as a local MySQL admin.
3. **Initialize local kiosk schema & DPAPI key**:
   ```powershell
   cd kiosk-local
   $env:KIOSK_DB_ADMIN_USER = "<local_migration_user>"
   $env:KIOSK_DB_ADMIN_PASSWORD = "<local_migration_password>"
   npm run init
   Remove-Item Env:KIOSK_DB_ADMIN_USER, Env:KIOSK_DB_ADMIN_PASSWORD
   npm run init
   cd ..
   ```

## 4. Build and Verify the ZK9500 Capture Helper

Connect the ZKTeco **ZK9500** USB fingerprint reader directly to a motherboard USB port, then run:

```powershell
cd kiosk-local
npm run build:scanner
.\native\zk9500\bin\ZK9500Capture.exe --diagnose
cd ..
```

Expected output when healthy: `DEVICE_COUNT:1` and `DIAG_OK:300x375`.

> **Note:** Close **ZK9500 Fingerprint Manager** before scanning on the kiosk — only one application can hold the USB reader open at a time.

## 5. Run the Services

Start each service in its own PowerShell window:

```powershell
# 1. Backend API (http://0.0.0.0:5000)
npm --prefix backend start

# 2. Local fingerprint bridge (http://127.0.0.1:5182)
npm --prefix kiosk-local run bridge

# 3. Admin web portal (http://localhost:5173)
npm --prefix admin run dev

# 4. Kiosk web UI (http://localhost:5174)
npm --prefix kiosk run dev
```

To access the Admin portal from another device on the same Wi-Fi/LAN, open `http://<HOST_LAN_IP>:5173/`.

## 6. Build and Run the Native Rust/Tauri Kiosk Desktop App

The compiled desktop binary (`kiosk/src-tauri/target/release/wis-kiosk.exe`) is ignored by Git so every machine builds cleanly from source (see [kiosk/README.md](kiosk/README.md)):

```powershell
npm --prefix kiosk run desktop:build
```

Build outputs in `kiosk/src-tauri/target/release/`:

- `wis-kiosk.exe` — Borderless fullscreen kiosk desktop app (`Alt+Tab` / taskbar closing supported)
- `WebView2Loader.dll` — Required runtime DLL (must stay in the same folder as `wis-kiosk.exe`)

> If `C:\Users\<USER>\Desktop\WIS Kiosk.lnk` already exists, `kiosk/scripts/build-desktop.mjs` automatically updates its target and working directory to `kiosk\src-tauri\target\release\wis-kiosk.exe`.

For development with hot reload:

```powershell
npm --prefix kiosk run desktop:dev
```

## 7. Personalized PDF Certificates

- **Dynamic name stamping**: When certificates are sent, `backend/services/certificates/certificatePdfGenerator.js` uses `pdf-lib` to fill and flatten matching AcroForm fields (`student_name`, `recipient_name`, `participant_name`, `full_name`, `name`) if present, or otherwise draws the student's centered bold name on page 1 at `CERTIFICATE_NAME_Y_RATIO` (default `0.5`) without modifying the uploaded template file.
- **IN + OUT requirement**: Only attendees with both `time_in` and `time_out` recorded are eligible for certificates.
- **Automatic delivery**: When an `attendance.out` sync operation commits to the central backend for an approved event with a certificate template, the backend automatically stamps and emails the student's PDF certificate via SMTP. Admins can also review status, send pending, or resend certificates from **Admin → Certificates**.

## Troubleshooting

- **`WebView2Loader.dll was not found` ("System Error")**: Always launch `wis-kiosk.exe` directly from `kiosk\src-tauri\target\release\` (not from Cargo's internal `target\release\build\...\out\` directory) so `WebView2Loader.dll` sits alongside the executable.
- **`Access is denied` / `os error 32` during `desktop:build`**: Close any running `wis-kiosk.exe` window before rebuilding.
- **`ZKFinger SDK initialization failed (-1)`**: Plug the ZK9500 directly into a rear/motherboard USB port (avoid unpowered USB hubs) and verify `zkusbdevices.inf` is installed in Device Manager.
- **`Cannot open the reader`**: Close **ZK9500 Fingerprint Manager** or any other running `ZK9500Capture.exe` process.
- **`[TEST]` events**: Any approved event whose name starts with `[TEST]` stays visible on the kiosk every day with both **Attendance In** and **Attendance OUT** open simultaneously for testing. Remove `[TEST]` events from `thesis_db.events` before production deployment.
