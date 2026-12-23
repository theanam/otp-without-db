export function createNewOTP(
    phone: string,
    otp: string,
    key?: string,
    expiresAfter?: number,
    algorithm?: string
): string;

export function verifyOTP(
    phone: string,
    otp: string,
    hash: string,
    key?: string,
    algorithm?: string
): boolean;
