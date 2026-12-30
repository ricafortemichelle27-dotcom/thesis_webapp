import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

const backendDir = fileURLToPath(new URL("..", import.meta.url));
const envPath = path.join(backendDir, ".env");
dotenv.config({ path: envPath });

function buildSslConfig() {
    const sslEnabled = String(process.env.DB_SSL || "").toLowerCase() === "true";
    if (!sslEnabled) return undefined;

    const rejectUnauthorized =
        String(process.env.DB_SSL_REJECT_UNAUTHORIZED || "true").toLowerCase() !== "false";

    const ssl = { rejectUnauthorized };

    if (process.env.DB_SSL_CA) {
        ssl.ca = process.env.DB_SSL_CA.replace(/\\n/g, "\n");
    } else if (process.env.DB_SSL_CA_PATH) {
        const caPath = path.isAbsolute(process.env.DB_SSL_CA_PATH)
            ? process.env.DB_SSL_CA_PATH
            : path.resolve(backendDir, process.env.DB_SSL_CA_PATH);
        if (!fs.existsSync(caPath)) {
            throw new Error(`DB_SSL_CA_PATH file not found: ${caPath}`);
        }
        ssl.ca = fs.readFileSync(caPath, "utf8");
    }

    return ssl;
}

export function buildDbConfig(overrides = {}) {
    const ssl = buildSslConfig();
    return {
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
        maxIdle: 5,
        idleTimeout: 60000,
        connectTimeout: 20000,
        ...(ssl ? { ssl } : {}),
        ...overrides,
    };
}

const TRANSIENT_CONNECTION_ERRORS = new Set([
    "ECONNRESET",
    "PROTOCOL_CONNECTION_LOST",
    "EPIPE",
    "ETIMEDOUT",
]);

function withTransientRetry(pool, methodName) {
    const original = pool[methodName].bind(pool);
    pool[methodName] = async (...args) => {
        try {
            return await original(...args);
        } catch (error) {
            const code = error?.code || error?.errorno;
            if (!TRANSIENT_CONNECTION_ERRORS.has(code)) {
                throw error;
            }
            return original(...args);
        }
    };
}

const db = mysql.createPool(buildDbConfig());
withTransientRetry(db, "query");
withTransientRetry(db, "execute");

export default db;