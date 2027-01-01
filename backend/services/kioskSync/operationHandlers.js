import { createHash } from "node:crypto";
import {
    doesStudentMatchEligibility,
    studentFields,
    validateOperation,
} from "../../../shared/kiosk-sync-contract.mjs";
import defaultDb from "../../config/db.js";
import { publishLiveUpdate } from "../../utils/liveEvents.js";
import { autoDeliverCertificateOnCheckout } from "../certificates/certificateDeliveryService.js";
import { SyncConflict } from "./conflicts.js";

const sqlTime = (value) => value.replace("T", " ").replace("Z", "");
const comparable = (value) => (value ?? "").normalize("NFKC").trim().toLocaleLowerCase("en-US");

async function handleStudentRegistration(connection, data) {
    await connection.query(
        `INSERT INTO students(${studentFields.join(",")}) VALUES (${studentFields.map(() => "?").join(",")})
            ON DUPLICATE KEY UPDATE id=id`,
        studentFields.map((field) => data[field])
    );
    const [[student]] = await connection.query(
        `SELECT id,${studentFields.join(",")},status FROM students WHERE student_id=? FOR UPDATE`,
        [data.student_id]
    );
    // Do not overwrite or link a different person's record based only on an entered student number.
    if (
        !["active", "approved", "pending"].includes(student.status) ||
        studentFields.some((field) => comparable(student[field]) !== comparable(data[field]))
    ) {
        throw new SyncConflict("Student number requires identity review");
    }
    return student.id;
}

async function handleAttendanceOperation(connection, kind, data) {
    const [[student]] = await connection.query(
        "SELECT status,department,major_program,year_level FROM students WHERE id=? FOR UPDATE",
        [data.student_id]
    );
    const [[event]] = await connection.query("SELECT status FROM events WHERE id=? FOR UPDATE", [
        data.event_id,
    ]);
    if (
        !student ||
        !["active", "approved", "pending"].includes(student.status) ||
        !event ||
        event.status !== "approved"
    ) {
        throw new SyncConflict("Student/event no longer available for attendance");
    }
    const [rules] = await connection.query(
        "SELECT department,major_program,year_level FROM event_eligibility WHERE event_id=?",
        [data.event_id]
    );
    if (!doesStudentMatchEligibility(student, rules)) {
        throw new SyncConflict("Student eligibility changed");
    }
    const time = sqlTime(data.occurred_at);
    if (kind === "attendance.in") {
        // Across kiosks, keep one row and the earliest time in.
        await connection.query(
            `INSERT INTO kiosk_attendance(student_id,event_id,time_in) VALUES (?,?,?)
                ON DUPLICATE KEY UPDATE time_in=LEAST(time_in,VALUES(time_in))`,
            [data.student_id, data.event_id, time]
        );
    } else {
        const [[row]] = await connection.query(
            `SELECT id,DATE_FORMAT(time_in,'%Y-%m-%d %H:%i:%s.%f') AS time_in FROM kiosk_attendance WHERE student_id=? AND event_id=? FOR UPDATE`,
            [data.student_id, data.event_id]
        );
        if (!row || time < row.time_in.slice(0, 23)) {
            throw new SyncConflict("Time out requires an earlier time in");
        }
        await connection.query(
            "UPDATE kiosk_attendance SET time_out=GREATEST(COALESCE(time_out,?),?) WHERE id=?",
            [time, time, row.id]
        );
    }
    const [[attendance]] = await connection.query(
        "SELECT id FROM kiosk_attendance WHERE student_id=? AND event_id=?",
        [data.student_id, data.event_id]
    );
    return attendance.id;
}

// A receipt and its business write share one InnoDB transaction. A lost response is safe to retry.
export async function receiveOperation(pool, raw) {
    const operation = validateOperation(raw);
    const hash = createHash("sha256").update(JSON.stringify(operation)).digest("hex");
    const { kiosk_id, operation_id, kind, data } = operation;
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query(
            `INSERT INTO kiosk_sync_receipts(kiosk_id,operation_id,request_sha256,kind)
                VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE operation_id=operation_id`,
            [kiosk_id, operation_id, hash, kind]
        );
        const [[receipt]] = await connection.query(
            "SELECT request_sha256,kind,central_id FROM kiosk_sync_receipts WHERE kiosk_id=? AND operation_id=? FOR UPDATE",
            [kiosk_id, operation_id]
        );
        if (receipt.request_sha256 !== hash || receipt.kind !== kind) {
            throw new SyncConflict("Operation ID reused with different content");
        }
        let central_id = receipt.central_id;
        const wasNewOperation = central_id == null;
        if (central_id == null && kind === "student.register") {
            central_id = await handleStudentRegistration(connection, data);
        } else if (central_id == null) {
            central_id = await handleAttendanceOperation(connection, kind, data);
        }
        await connection.query(
            "UPDATE kiosk_sync_receipts SET central_id=? WHERE kiosk_id=? AND operation_id=?",
            [central_id, kiosk_id, operation_id]
        );
        await connection.commit();
        if (wasNewOperation) {
            if (kind === "student.register") {
                publishLiveUpdate("students", { action: "synced", entityId: central_id });
            } else {
                publishLiveUpdate("attendance", {
                    action: kind,
                    entityId: central_id,
                    eventId: data.event_id,
                    studentId: data.student_id,
                });
                if (kind === "attendance.out" && pool === defaultDb) {
                    void autoDeliverCertificateOnCheckout({
                        eventId: data.event_id,
                        studentId: data.student_id,
                    }).catch((error) => {
                        console.error("Auto certificate delivery failed:", error);
                    });
                }
            }
        }
        return { kiosk_id, operation_id, kind, central_id };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}
