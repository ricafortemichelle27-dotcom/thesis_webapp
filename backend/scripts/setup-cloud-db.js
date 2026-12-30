import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";
import { fileURLToPath } from "url";
import { buildDbConfig } from "../config/db.js";

const backendDir = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const verifyOnly = args.includes("--verify-only");
const allowLocal = args.includes("--allow-local");
const fileArg = args.find((a) => !a.startsWith("--"));
const sqlPath = fileArg
    ? path.resolve(process.cwd(), fileArg)
    : path.join(backendDir, "backups", "thesis_db_export.sql");

function isLoopbackHost(host = "") {
    const h = String(host).trim().toLowerCase();
    return h === "localhost" || h === "127.0.0.1" || h === "::1";
}

async function main() {
    const config = buildDbConfig({ multipleStatements: !verifyOnly });
    if (!config.host || !config.user || !config.database) {
        throw new Error("Missing DB_HOST, DB_USER, or DB_NAME in backend/.env");
    }

    if (!verifyOnly && isLoopbackHost(config.host) && !allowLocal) {
        throw new Error(
            `Refusing to import into loopback host "${config.host}". Update backend/.env with your Aiven MySQL credentials first (or pass --allow-local).`
        );
    }

    console.log(`Connecting to ${config.host}:${config.port}/${config.database} (SSL: ${config.ssl ? "enabled" : "off"})...`);
    const conn = await mysql.createConnection(config);

    try {
        const [[info]] = await conn.query(
            "SELECT DATABASE() AS db, VERSION() AS version, @@sql_mode AS sql_mode"
        );
        const [sslRows] = await conn.query("SHOW SESSION STATUS LIKE 'Ssl_cipher'");
        const sslCipher = sslRows?.[0]?.Value || "(none)";
        console.log(`Connected: db=${info.db}, version=${info.version}, ssl_cipher=${sslCipher}`);

        if (!verifyOnly) {
            if (!fs.existsSync(sqlPath)) {
                throw new Error(`SQL dump file not found: ${sqlPath}`);
            }
            const sql = fs.readFileSync(sqlPath, "utf8");
            console.log(`Importing ${sqlPath} (${sql.length} bytes)...`);
            await conn.query(sql);
            console.log("Import completed.");
        }

        const [tables] = await conn.query("SHOW TABLES");
        console.log(`Tables in ${info.db}: ${tables.length}`);
        for (const row of tables) {
            const name = Object.values(row)[0];
            const [[{ cnt }]] = await conn.query(`SELECT COUNT(*) AS cnt FROM \`${name}\``);
            console.log(`  - ${name}: ${cnt} rows`);
        }
    } finally {
        await conn.end();
    }
}

main().catch((err) => {
    console.error("Cloud DB setup error:", err.message);
    process.exit(1);
});
