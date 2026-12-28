# WIS Kiosk UI & Native Desktop App

This package contains the Westmead International School attendance kiosk frontend (React + Vite) and its native Windows desktop shell (`src-tauri/`, built with **Rust + Tauri v2 + Edge WebView2** — no Electron).

For full system setup (backend, MySQL databases, ZK9500 driver/SDK, and environment configuration), see the [root README](../README.md).

## Prerequisites

- **Node.js** and `npm`
- **Microsoft Edge WebView2 Runtime** (preinstalled on most Windows 10/11 machines)
- **Rust toolchain** (`rustup` / `cargo`) — MSVC, or `x86_64-pc-windows-gnu` with portable `llvm-mingw` under `%USERPROFILE%\.local\llvm-mingw`

## Commands

```powershell
# Install dependencies
npm install

# Run the kiosk web UI on http://0.0.0.0:5174
npm run dev

# Run the kiosk web UI on loopback only (http://127.0.0.1:5174)
npm run dev:kiosk

# Lint source files
npm run lint

# Build web assets only (dist/)
npm run build

# Run the native Tauri desktop app in dev mode
npm run desktop:dev

# Build the release desktop executable (wis-kiosk.exe + WebView2Loader.dll)
npm run desktop:build
```

## Desktop Build Output

Compiled artifacts in `src-tauri/target/release/` are excluded from Git via `.gitignore`. After running `npm run desktop:build`:

- Executable: `src-tauri/target/release/wis-kiosk.exe`
- Required runtime DLL: `src-tauri/target/release/WebView2Loader.dll` (keep in the same folder as `wis-kiosk.exe`)
- If `Desktop\WIS Kiosk.lnk` exists on Windows, `scripts/build-desktop.mjs` automatically keeps it pointed at `src-tauri/target/release/wis-kiosk.exe`.

## Window Behavior

The desktop app launches in borderless fullscreen (`fullscreen: true`, `decorations: false`) with `alwaysOnTop: false` and `skipTaskbar: false`, so operators can switch away with `Alt+Tab` or the Windows key and close the kiosk from the taskbar when needed.

## Troubleshooting

- Close any open `wis-kiosk.exe` window before running `npm run desktop:build` to avoid file-lock errors.
- Always launch `wis-kiosk.exe` from `src-tauri/target/release/` rather than Cargo's intermediate `target/release/build/.../out/` folder so `WebView2Loader.dll` loads properly.
