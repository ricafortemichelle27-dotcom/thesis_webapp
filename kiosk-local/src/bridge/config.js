import { fileURLToPath } from 'node:url';
import { loadEnvironment } from '../config.js';

/** Load environment variables and validate loopback kiosk bridge configuration. */
export function loadBridgeConfig() {
    loadEnvironment();

    const port = Number(process.env.KIOSK_BRIDGE_PORT || 5182);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Invalid KIOSK_BRIDGE_PORT');
    }

    const configuredOrigins = (
        process.env.KIOSK_UI_ORIGINS ||
        'http://localhost:5174,http://127.0.0.1:5174'
    )
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);

    const allowedOrigins = [
        ...new Set([
            ...configuredOrigins,
            'http://tauri.localhost',
            'https://tauri.localhost',
        ]),
    ];

    if (
        allowedOrigins.some((origin) => {
            try {
                const url = new URL(origin);
                return (
                    !['http:', 'https:'].includes(url.protocol) ||
                    !['localhost', '127.0.0.1', 'tauri.localhost'].includes(url.hostname) ||
                    url.origin !== origin
                );
            } catch {
                return true;
            }
        })
    ) {
        throw new Error('KIOSK_UI_ORIGINS must contain exact localhost origins');
    }

    const rawScannerMode = String(process.env.KIOSK_SCANNER_MODE || 'zk9500')
        .trim()
        .toLowerCase();
    if (!['zk9500', 'winbio'].includes(rawScannerMode)) {
        throw new Error('KIOSK_SCANNER_MODE must be "zk9500" or "winbio"');
    }

    const helperPath = fileURLToPath(
        new URL(
            rawScannerMode === 'winbio'
                ? '../../native/winbio/bin/WinBioCapture.exe'
                : '../../native/zk9500/bin/ZK9500Capture.exe',
            import.meta.url,
        ),
    );

    return {
        port,
        allowedOrigins,
        helperPath,
        scannerMode: rawScannerMode,
    };
}
