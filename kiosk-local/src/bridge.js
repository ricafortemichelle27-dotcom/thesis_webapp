import { createServer } from 'node:http';
import { KioskDatabase } from './database.js';
import { loadWindowsKey } from './windows-key.js';
import { mysqlConfig } from './config.js';
import { loadBridgeConfig } from './bridge/config.js';
import { errorText, sendJson } from './bridge/httpUtils.js';
import { createSessionManager } from './bridge/sessionManager.js';
import { createSyncCoordinator } from './bridge/backgroundSync.js';
import { createScanWorkflows } from './bridge/workflows.js';
import { createRequestHandler } from './bridge/router.js';

const config = loadBridgeConfig();
let database;

async function main() {
    const protectedKey = loadWindowsKey();
    try {
        database = await KioskDatabase.open({
            config: mysqlConfig(),
            key: protectedKey.key,
            keyId: protectedKey.keyId,
        });
    } finally {
        protectedKey.key.fill(0);
    }

    const sessionManager = createSessionManager();
    const syncCoordinator = createSyncCoordinator(() => database);
    const workflows = createScanWorkflows({
        getDatabase: () => database,
        helperPath: config.helperPath,
        scannerMode: config.scannerMode,
        sessionManager,
        triggerBackgroundSync: syncCoordinator.triggerBackgroundSync,
    });
    const handleRequest = createRequestHandler({ config, sessionManager, workflows });

    const server = createServer((request, response) => {
        void handleRequest(request, response).catch((error) => {
            if (!response.headersSent) {
                sendJson(response, 500, { message: 'Kiosk fingerprint service error.' });
            } else {
                response.destroy();
            }
            process.stderr.write(`Kiosk bridge request failed: ${errorText(error)}\n`);
        });
    });

    server.requestTimeout = 20_000;
    server.headersTimeout = 10_000;
    server.keepAliveTimeout = 5_000;
    server.listen(config.port, '127.0.0.1', () => {
        process.stdout.write(
            `Kiosk fingerprint bridge listening on http://127.0.0.1:${config.port} (scanner: ${config.scannerMode})\n`,
        );
    });

    syncCoordinator.triggerBackgroundSync();
    const stopLiveStream = syncCoordinator.startBackendLiveStream();

    const shutdown = () => {
        stopLiveStream();
        sessionManager.cancelAllSessions();
        server.close();
        database?.close().catch(() => {});
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
}

main().catch((error) => {
    process.stderr.write(`Kiosk fingerprint bridge could not start: ${errorText(error)}\n`);
    process.exitCode = 1;
});
