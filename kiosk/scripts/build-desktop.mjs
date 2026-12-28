import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const kioskRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cargoBin = path.join(os.homedir(), '.cargo', 'bin');
const mingwToolsDir = path.join(os.homedir(), '.local', 'mingw-tools');
const llvmMingwBase = path.join(os.homedir(), '.local', 'llvm-mingw');

function resolveMingwToolsDir() {
    if (existsSync(path.join(mingwToolsDir, 'x86_64-w64-mingw32-windres.exe'))) {
        return mingwToolsDir;
    }
    return null;
}

function resolveLlvmMingwGcc() {
    if (!existsSync(llvmMingwBase)) return null;
    const direct = path.join(llvmMingwBase, 'bin', 'x86_64-w64-mingw32-gcc.exe');
    if (existsSync(direct)) return direct;
    for (const entry of readdirSync(llvmMingwBase, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const candidate = path.join(llvmMingwBase, entry.name, 'bin', 'x86_64-w64-mingw32-gcc.exe');
        if (existsSync(candidate)) return candidate;
    }
    return null;
}

function findWebView2Loader(buildRoot) {
    if (!existsSync(buildRoot)) return null;
    const candidates = [];
    const roots = [];
    for (const entry of readdirSync(buildRoot, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        if (entry.name === 'webview2-com-sys') {
            const groupDir = path.join(buildRoot, entry.name);
            for (const sub of readdirSync(groupDir, { withFileTypes: true })) {
                if (sub.isDirectory()) roots.push(path.join(groupDir, sub.name, 'out'));
            }
        } else if (entry.name.startsWith('webview2-com-sys-')) {
            roots.push(path.join(buildRoot, entry.name, 'out'));
        }
    }

    for (const outDir of roots) {
        if (!existsSync(outDir)) continue;
        const stack = [outDir];
        while (stack.length > 0) {
            const current = stack.pop();
            for (const item of readdirSync(current, { withFileTypes: true })) {
                const fullPath = path.join(current, item.name);
                if (item.isDirectory()) {
                    stack.push(fullPath);
                } else if (item.isFile() && item.name.toLowerCase() === 'webview2loader.dll') {
                    candidates.push(fullPath);
                }
            }
        }
    }
    return candidates.find((p) => /[\\/]x64[\\/]/i.test(p)) || candidates[0] || null;
}

function syncDesktopShortcut(exePath, releaseDir, iconPath) {
    if (process.platform !== 'win32') return;
    const shortcutPath = path.join(os.homedir(), 'Desktop', 'WIS Kiosk.lnk');
    if (!existsSync(shortcutPath)) return;

    const psEscape = (value) => value.replace(/'/g, "''");
    const script = [
        '$sh = New-Object -ComObject WScript.Shell;',
        `$lnk = $sh.CreateShortcut('${psEscape(shortcutPath)}');`,
        `$lnk.TargetPath = '${psEscape(exePath)}';`,
        `$lnk.WorkingDirectory = '${psEscape(releaseDir)}';`,
        ...(existsSync(iconPath) ? [`$lnk.IconLocation = '${psEscape(iconPath)},0';`] : []),
        `$lnk.Description = 'Westmead International School Kiosk';`,
        '$lnk.Save();',
    ].join(' ');

    const res = spawnSync('powershell.exe', ['-NoProfile', '-Command', script], {
        stdio: 'inherit',
    });
    if (res.status !== 0) {
        console.warn('Warning: Could not refresh Desktop shortcut target cleanly.');
    } else {
        console.log(`Synced shortcut:      ${shortcutPath} -> ${exePath}`);
    }
}

const llvmGcc = process.platform === 'win32' ? resolveLlvmMingwGcc() : null;
const envPathParts = [cargoBin];
if (llvmGcc) envPathParts.push(path.dirname(llvmGcc));
const mingwTools = resolveMingwToolsDir();
if (mingwTools) envPathParts.push(mingwTools);
if (process.env.PATH) {
    envPathParts.push(
        ...process.env.PATH.split(path.delimiter).filter(
            (entry) => entry && !/self-contained/i.test(entry),
        ),
    );
}

const rustFlagsParts = [];
if (process.env.RUSTFLAGS) rustFlagsParts.push(process.env.RUSTFLAGS);
if (llvmGcc) {
    rustFlagsParts.push(`-C linker=${llvmGcc}`, '-C link-self-contained=yes');
}

const buildEnv = {
    ...process.env,
    PATH: envPathParts.join(path.delimiter),
    ...(rustFlagsParts.length > 0 ? { RUSTFLAGS: rustFlagsParts.join(' ') } : {}),
};

const result = spawnSync('npx', ['tauri', 'build', '--no-bundle'], {
    cwd: kioskRoot,
    env: buildEnv,
    stdio: 'inherit',
    shell: process.platform === 'win32',
});

if (result.status !== 0) {
    process.exit(result.status ?? 1);
}

const releaseDir = path.join(kioskRoot, 'src-tauri', 'target', 'release');
const exePath = path.join(releaseDir, 'wis-kiosk.exe');
const dllDestPath = path.join(releaseDir, 'WebView2Loader.dll');
const dllSourcePath = findWebView2Loader(path.join(releaseDir, 'build'));
if (dllSourcePath) {
    copyFileSync(dllSourcePath, dllDestPath);
} else if (!existsSync(dllDestPath)) {
    console.error('Could not locate WebView2Loader.dll in webview2-com-sys build output.');
    process.exit(1);
}

if (!existsSync(exePath) || !existsSync(dllDestPath)) {
    console.error('Desktop build output missing wis-kiosk.exe or WebView2Loader.dll.');
    process.exit(1);
}

const iconPath = path.join(kioskRoot, 'src-tauri', 'icons', 'icon.ico');
syncDesktopShortcut(exePath, releaseDir, iconPath);

console.log(`Built desktop binary: ${exePath} (${statSync(exePath).size} bytes)`);
console.log(`Copied runtime DLL:   ${dllDestPath} (${statSync(dllDestPath).size} bytes)`);
