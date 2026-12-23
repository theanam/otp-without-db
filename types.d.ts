export function createNewOTP(
    phone: string,
    otp: string | number,
    key?: string,
    expiresAfter?: number,
    algorithm?: string
): string;

export function verifyOTP(
    phone: string,
    otp: string | number,
    hash: string,
    key?: string,
    algorithm?: string
): boolean;
