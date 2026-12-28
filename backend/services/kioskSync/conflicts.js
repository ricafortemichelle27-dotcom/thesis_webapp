/** Error raised when a kiosk sync operation conflicts with central server state. */
export class SyncConflict extends Error {
    constructor(message) {
        super(message);
        this.status = 409;
    }
}
