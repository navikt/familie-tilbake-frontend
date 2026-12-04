export class Feil extends Error {
    status: number;
    constructor(
        message: string,
        status: number,
        public readonly traceId?: string
    ) {
        super(message);
        this.status = status;
    }
}
