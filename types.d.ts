/**
 * Creates the hash to send back to the user along with the OTP.
 * @param phone Phone number or email address.
 * @param otp The OTP you send to the user.
 * @param key Secret key for the HMAC. Default: `""`.
 * @param expiresAfter Minutes until the OTP expires. Default: `5`.
 * @param algorithm HMAC algorithm. Default: `"sha256"`.
 * @returns `hash.expires.salt`
 */
export function createNewOTP(
    phone: string,
    otp: string | number,
    key?: string,
    expiresAfter?: number,
    algorithm?: string
): string;

/**
 * Checks an OTP against the hash returned by the user.
 * @param phone Phone number or email address used to create the hash.
 * @param otp The OTP entered by the user.
 * @param hash The hash returned by `createNewOTP`.
 * @param key Secret key used to create the hash. Default: `""`.
 * @param algorithm Algorithm used to create the hash. Default: `"sha256"`.
 * @returns `false` if the OTP is wrong or expired, or the hash is malformed.
 */
export function verifyOTP(
    phone: string,
    otp: string | number,
    hash: string,
    key?: string,
    algorithm?: string
): boolean;
