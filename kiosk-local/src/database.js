import mysql from 'mysql2/promise';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { studentProfile } from '../../shared/kiosk-sync-contract.mjs';
import { validateLocalConfig } from './config.js';
import { verifySchema, verifyServer } from './migrations.js';
import { getAttendance, recordAttendance } from './database/attendanceRepository.js';
import { applySnapshot, acknowledge, bindBackend, cacheSelection, claimNext, enqueueOutbox, fail, retryConflict, syncStatus } from './database/syncRepository.js';
import { getEvent } from './database/eventRepository.js';
import {
    deleteFingerprint,
    enrollFingerprint,
    listFingerprints,
    withFingerprint,
    withFingerprintIndex,
} from './database/fingerprintRepository.js';
import { findStudent, getStudent, registerStudent } from './database/studentRepository.js';

const constructionToken = Symbol('KioskDatabase.open');

export class KioskDatabase {
    #pool;
    #session = new AsyncLocalStorage();
    #key;
    #keyId;
    #kioskId;
    #ctx;

    constructor(token, { config, key, keyId }) {
        if (token !== constructionToken) throw new Error('Use await KioskDatabase.open(options)');
        if (!Buffer.isBuffer(key) || key.length !== 32 || typeof keyId !== 'string' || !keyId || keyId.length > 100) {
            throw new Error('A protected 256-bit template key and key ID are required');
        }
        this.#pool = mysql.createPool(validateLocalConfig(config));
        this.#key = Buffer.from(key);
        this.#keyId = keyId;
        this.#ctx = {
            all: (sql, params) => this.#all(sql, params),
            get: (sql, params) => this.#get(sql, params),
            run: (sql, params) => this.#run(sql, params),
            transaction: (work) => this.#transaction(work),
            key: this.#key,
            keyId: this.#keyId,
        };
    }

    static async open(options) {
        const db = new KioskDatabase(constructionToken, options);
        try {
            await verifyServer(db.#pool);
            await verifySchema(db.#pool);
            await db.#transaction(async () => {
                const row = await db.#get('SELECT * FROM kiosk_metadata WHERE singleton=1');
                if (!row) throw new Error('Kiosk metadata missing');
                db.#kioskId = row.kiosk_id;
                const check = createHmac('sha256', db.#key)
                    .update(`thesis-kiosk-key-v1:${row.kiosk_id}`)
                    .digest();
                if (row.template_key_check === null) {
                    const templates = await db.#get('SELECT COUNT(*) AS n FROM fingerprint_templates');
                    if (templates.n) throw new Error('Unbound key with existing templates; recovery required');
                    await db.#run('UPDATE kiosk_metadata SET template_key_id=?,template_key_check=? WHERE singleton=1', [
                        db.#keyId,
                        check,
                    ]);
                } else if (
                    row.template_key_id !== db.#keyId ||
                    row.template_key_check.length !== check.length ||
                    !timingSafeEqual(row.template_key_check, check)
                ) {
                    throw new Error('Template encryption key does not match this kiosk database');
                }
            });
            return db;
        } catch (error) {
            await db.close();
            throw error;
        }
    }

    async #all(sql, params = []) {
        const [rows] = await (this.#session.getStore() ?? this.#pool).execute(sql, params);
        return rows;
    }
    async #get(sql, params = []) {
        return (await this.#all(sql, params))[0];
    }
    async #run(sql, params = []) {
        return this.#all(sql, params);
    }
    async #transaction(work) {
        if (this.#session.getStore()) return work();
        const connection = await this.#pool.getConnection();
        try {
            await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
            await connection.beginTransaction();
            // One short writer at a time per physical kiosk, across pools/processes.
            // No HTTP call holds this lock; async callers always use the same transaction connection.
            await connection.query('SELECT singleton FROM kiosk_metadata WHERE singleton=1 FOR UPDATE');
            const result = await this.#session.run(connection, work);
            await connection.commit();
            return result;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    async close() {
        try {
            await this.#pool.end();
        } finally {
            this.#key.fill(0);
        }
    }

    get kioskId() {
        return this.#kioskId;
    }

    #enqueue = (kind, student, attendance) => enqueueOutbox(this.#ctx, kind, student, attendance);

    async bindBackend(origin) {
        return bindBackend(this.#ctx, origin);
    }

    async registerStudent(input) {
        return registerStudent(this.#ctx, this.#enqueue, input);
    }

    async registerStudentWithFingerprint(input, fingerprint) {
        const profile = studentProfile(input);
        if (
            !fingerprint ||
            !Number.isInteger(fingerprint.fingerPosition) ||
            fingerprint.fingerPosition < 1 ||
            fingerprint.fingerPosition > 10 ||
            typeof fingerprint.templateFormat !== 'string' ||
            !fingerprint.templateFormat.trim() ||
            typeof fingerprint.sdkVersion !== 'string' ||
            !fingerprint.sdkVersion.trim() ||
            !Buffer.isBuffer(fingerprint.template) ||
            fingerprint.template.length === 0 ||
            fingerprint.template.length > 1024 * 1024
        ) {
            throw new Error('A valid fingerprint template, format, SDK version, and finger position are required');
        }
        return this.#transaction(async () => {
            const student = await this.registerStudent(profile);
            const existing = await this.#get(
                'SELECT local_template_id FROM fingerprint_templates WHERE local_student_id=? AND finger_position=?',
                [student.local_student_id, fingerprint.fingerPosition],
            );
            if (existing) throw new Error('This student already has that finger enrolled');
            const templateId = await this.enrollFingerprint(student.local_student_id, fingerprint);
            return { student, templateId };
        });
    }

    async getStudent(localId) {
        return getStudent(this.#ctx, localId);
    }

    async findStudent(studentNumber) {
        return findStudent(this.#ctx, studentNumber);
    }

    async getEvent(id) {
        return getEvent(this.#ctx, id);
    }

    async applySnapshot(payload, scope = 'selected-cache') {
        return applySnapshot(this.#ctx, payload, scope);
    }

    async enrollFingerprint(localStudentId, fingerprint) {
        return enrollFingerprint(this.#ctx, localStudentId, fingerprint);
    }

    async withFingerprint(templateId, useTemplate) {
        return withFingerprint(this.#ctx, templateId, useTemplate);
    }

    async listFingerprints(localStudentId) {
        return listFingerprints(this.#ctx, localStudentId);
    }

    async withFingerprintIndex(consumer) {
        return withFingerprintIndex(this.#ctx, consumer);
    }

    async deleteFingerprint(templateId) {
        return deleteFingerprint(this.#ctx, templateId);
    }

    async getAttendance(localStudentId, eventId) {
        return getAttendance(this.#ctx, localStudentId, eventId);
    }

    async recordAttendance(localStudentId, eventId, direction, occurredAt) {
        return recordAttendance(this.#ctx, this.#enqueue, localStudentId, eventId, direction, occurredAt);
    }

    async claimNext(now = Date.now()) {
        return claimNext(this.#ctx, this.kioskId, now);
    }

    async acknowledge(operationId, leaseToken, receipt) {
        return acknowledge(this.#ctx, this.kioskId, operationId, leaseToken, receipt);
    }

    async fail(operationId, leaseToken, options) {
        return fail(this.#ctx, operationId, leaseToken, options);
    }

    async retryConflict(operationId) {
        return retryConflict(this.#ctx, operationId);
    }

    async syncStatus() {
        return syncStatus(this.#ctx);
    }

    async cacheSelection() {
        return cacheSelection(this.#ctx);
    }
}
