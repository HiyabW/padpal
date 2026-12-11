const STORAGE_KEY = 'padpal.signupOtpHandoff';

export type SignupOtpHandoff = {
  phone: string;
  otpPreSent: boolean;
  otpSendError: string;
  at: number;
};

export function writeSignupOtpHandoff(handoff: Omit<SignupOtpHandoff, 'at'>): void {
  try {
    const payload: SignupOtpHandoff = { ...handoff, at: Date.now() };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage failures (private mode / quota).
  }
}

export function consumeSignupOtpHandoff(): SignupOtpHandoff | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(STORAGE_KEY);
    const parsed = JSON.parse(raw) as SignupOtpHandoff;
    if (!parsed?.phone) return null;
    // Ignore stale handoffs older than 10 minutes.
    if (Date.now() - Number(parsed.at || 0) > 10 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}
