import { randomUUID } from 'node:crypto';
import { decryptTemplate, encryptTemplate } from '../crypto.js';
import { nowISO } from './constants.js';
import { getStudent } from './studentRepository.js';

/** Encrypt and enroll a fingerprint template for an active local student. */
export async function enrollFingerprint(ctx, localStudentId, { fingerPosition, templateFormat, sdkVersion, template }) {
    if (
        !Number.isInteger(fingerPosition) ||
        fingerPosition < 1 ||
        fingerPosition > 10 ||
        typeof templateFormat !== 'string' ||
        !templateFormat.trim() ||
        typeof sdkVersion !== 'string' ||
        !sdkVersion.trim()
    ) {
        throw new Error('Template format, SDK version, and finger position required');
    }

    return ctx.transaction(async () => {
        if ((await getStudent(ctx, localStudentId))?.status !== 'active') {
            throw new Error('Active student required');
        }
        const row = {
            local_template_id: randomUUID(),
            local_student_id: localStudentId,
            finger_position: fingerPosition,
            template_format: templateFormat,
            sdk_version: sdkVersion,
            key_id: ctx.keyId,
        };
        const encrypted = encryptTemplate(template, row, ctx.key);
        await ctx.run(
            `INSERT INTO fingerprint_templates VALUES (?,?,?,?,?,?,?,?,?,?)
                ON DUPLICATE KEY UPDATE local_template_id=VALUES(local_template_id),
                template_format=VALUES(template_format),sdk_version=VALUES(sdk_version),key_id=VALUES(key_id),
                ciphertext=VALUES(ciphertext),nonce=VALUES(nonce),auth_tag=VALUES(auth_tag),enrolled_at=VALUES(enrolled_at)`,
            [...Object.values(row), encrypted.ciphertext, encrypted.nonce, encrypted.auth_tag, nowISO()],
        );
        return row.local_template_id;
    });
}

/** Decrypt one stored template synchronously for the trusted scanner process only. */
export async function withFingerprint(ctx, templateId, useTemplate) {
    const row = await ctx.get('SELECT * FROM fingerprint_templates WHERE local_template_id = ?', [templateId]);
    if (!row || row.key_id !== ctx.keyId) throw new Error('Template/key unavailable');
    const plaintext = decryptTemplate(row, ctx.key);
    try {
        const result = useTemplate(plaintext);
        if (result?.then) throw new Error('Template consumer must be synchronous');
        return result;
    } finally {
        plaintext.fill(0);
    }
}

/** Return non-biometric metadata for a student's enrolled fingers. */
export async function listFingerprints(ctx, localStudentId) {
    return await ctx.all(
        `SELECT local_template_id,finger_position,template_format,sdk_version,enrolled_at
            FROM fingerprint_templates WHERE local_student_id=?`,
        [localStudentId],
    );
}

/** Stream decrypted templates one at a time to the trusted native SDK matcher. */
export async function withFingerprintIndex(ctx, consumer) {
    if (!consumer || typeof consumer.begin !== 'function' || typeof consumer.template !== 'function') {
        throw new Error('Trusted fingerprint index consumer required');
    }
    const rows = await ctx.all('SELECT * FROM fingerprint_templates ORDER BY local_template_id');
    await consumer.begin(rows.length);
    for (const row of rows) {
        if (row.key_id !== ctx.keyId) throw new Error('Fingerprint template key unavailable');
        const plaintext = decryptTemplate(row, ctx.key);
        try {
            await consumer.template(plaintext, {
                localStudentId: row.local_student_id,
                fingerPosition: row.finger_position,
                templateFormat: row.template_format,
                sdkVersion: row.sdk_version,
            });
        } finally {
            plaintext.fill(0);
        }
    }
    return rows.length;
}

/** Delete an enrolled fingerprint template by template UUID. */
export async function deleteFingerprint(ctx, templateId) {
    return ctx.transaction(() => ctx.run('DELETE FROM fingerprint_templates WHERE local_template_id=?', [templateId]));
}
