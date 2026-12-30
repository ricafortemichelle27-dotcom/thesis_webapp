import { ensureCachedEvent } from './eventCache.js';
import { errorText } from './httpUtils.js';
import { executeNativeScanner } from './nativeScanner.js';

/** Build async enrollment and attendance verification scan workflows. */
export function createScanWorkflows({
    getDatabase,
    helperPath,
    scannerMode = 'zk9500',
    sessionManager,
    triggerBackgroundSync,
}) {
    const runEnrollment = async (session) => {
        const database = getDatabase();
        try {
            const result = await executeNativeScanner({
                database,
                helperPath,
                sessionManager,
                session,
                args: [],
            });
            if (result.cancelled) return;
            const { template } = result;
            sessionManager.setSession(
                session,
                'saving',
                'Encrypting and saving the fingerprint in the kiosk database…',
            );
            try {
                await database.registerStudentWithFingerprint(session.profile, {
                    fingerPosition: session.fingerPosition,
                    templateFormat:
                        scannerMode === 'winbio' ? 'WinBio-temp-test' : 'ZKFingerSDK-template',
                    sdkVersion: scannerMode === 'winbio' ? 'winbio-1.0' : '5.3.0.33',
                    template,
                });
            } catch (error) {
                if (error?.code === 'ER_DUP_ENTRY') {
                    throw new Error('This student already has that finger enrolled. Choose another finger.');
                }
                if (error?.message === 'Student number already exists with different details') throw error;
                throw new Error(
                    'The fingerprint was captured, but could not be saved to the kiosk database. Check the local database and retry.',
                );
            } finally {
                template?.fill(0);
            }
            sessionManager.setSession(
                session,
                'complete',
                'Fingerprint enrollment was encrypted and saved on this kiosk.',
            );
            triggerBackgroundSync();
        } catch (error) {
            if (session.cancelRequested) {
                sessionManager.setSession(session, 'cancelled', 'Fingerprint enrollment cancelled.');
            } else {
                sessionManager.setSession(session, 'failed', errorText(error));
            }
        } finally {
            sessionManager.clearActiveSession(session.id);
        }
    };

    const runAttendanceScan = async (session) => {
        const database = getDatabase();
        try {
            sessionManager.setSession(
                session,
                session.status,
                'Loading approved event configuration…',
            );
            await ensureCachedEvent(database, session.eventId);

            const result = await executeNativeScanner({
                database,
                helperPath,
                sessionManager,
                session,
                args: ['--identify'],
            });
            if (result.cancelled) return;

            const fid = session.matchedFid;
            const localStudentId =
                Number.isInteger(fid) && fid >= 1 ? result.studentIdsByFid[fid - 1] : null;
            if (!localStudentId) {
                session.errorCode = 'NOT_RECOGNIZED';
                throw new Error('The scanned fingerprint could not be matched with a registered student.');
            }

            sessionManager.setSession(
                session,
                'checking-eligibility',
                'Checking event eligibility and recording attendance…',
            );

            const student = await database.getStudent(localStudentId);
            if (!student) {
                session.errorCode = 'NOT_RECOGNIZED';
                throw new Error('Matched student profile is missing from the local kiosk database.');
            }

            const direction = session.attendanceMode === 'out' ? 'out' : 'in';
            const occurredAt = new Date().toISOString();
            let row;
            try {
                row = await database.recordAttendance(
                    localStudentId,
                    session.eventId,
                    direction,
                    occurredAt,
                );
            } catch (error) {
                if (['Student is not eligible', 'Time out requires an earlier time in'].includes(error?.message)) {
                    session.errorCode = 'NOT_ELIGIBLE';
                    throw error;
                }
                if (error?.message === 'Active student and approved cached event required') {
                    session.errorCode = 'NOT_ELIGIBLE';
                    throw new Error('Student or event is not active/approved for attendance.');
                }
                throw error;
            }

            const alreadyCompleted = row[`time_${direction}`] !== occurredAt;
            session.attendance = {
                eventId: String(session.eventId),
                participantId: student.student_id,
                studentName: `${student.firstname} ${student.lastname}`.trim(),
                checkInAt: row.time_in,
                checkOutAt: row.time_out,
                attendanceStatus: session.attendanceMode === 'late-in' ? 'Late' : 'On Time',
                direction,
                alreadyCompleted,
            };
            sessionManager.setSession(
                session,
                'complete',
                alreadyCompleted
                    ? `Attendance ${direction.toUpperCase()} has already been recorded for this event.`
                    : `Attendance ${direction.toUpperCase()} recorded successfully.`,
            );
            triggerBackgroundSync();
        } catch (error) {
            if (session.cancelRequested) {
                sessionManager.setSession(session, 'cancelled', 'Fingerprint attendance scan cancelled.');
            } else {
                sessionManager.setSession(session, 'failed', errorText(error));
            }
        } finally {
            sessionManager.clearActiveSession(session.id);
        }
    };

    return {
        runEnrollment,
        runAttendanceScan,
    };
}
