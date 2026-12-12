/**
 * @fileoverview Hands the signup phone-code state from sign-up to onboarding via sessionStorage,
 * so onboarding knows whether the code was already sent.
 */

const STORAGE_KEY = 'padpal.signupOtpHandoff';
/** Handoffs older than this are ignored. */
const HANDOFF_TTL_MS = 10 * 60 * 1000;

export type SignupOtpHandoff = {
  phone: string;
  otpPreSent: boolean;
  otpSendError: string;
  at: number;
};

/**
 * Saves the handoff for onboarding. Storage failures (private mode, quota) are ignored.
 * @param handoff - Phone, whether the code was sent, and any send error.
 */
export function writeSignupOtpHandoff(handoff: Omit<SignupOtpHandoff, 'at'>): void {
  try {
    const payload: SignupOtpHandoff = { ...handoff, at: Date.now() };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage failures (private mode / quota).
  }
}

/**
 * Reads and clears the handoff.
 * @returns The handoff, or null when missing, invalid or older than HANDOFF_TTL_MS.
 */
export function consumeSignupOtpHandoff(): SignupOtpHandoff | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(STORAGE_KEY);
    const parsed = JSON.parse(raw) as SignupOtpHandoff;
    if (!parsed?.phone) return null;
    if (Date.now() - Number(parsed.at || 0) > HANDOFF_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}
