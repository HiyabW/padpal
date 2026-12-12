import { consumeSignupOtpHandoff, writeSignupOtpHandoff } from './signupOtpHandoff';

const KEY = 'padpal.signupOtpHandoff';

afterEach(() => {
  sessionStorage.clear();
  jest.restoreAllMocks();
});

describe('signup OTP handoff', () => {
  test('round-trips once, then is cleared', () => {
    // Arrange
    writeSignupOtpHandoff({ phone: '5555550100', otpPreSent: true, otpSendError: '' });

    // Act
    const first = consumeSignupOtpHandoff();
    const second = consumeSignupOtpHandoff();

    // Assert
    expect(first).toMatchObject({ phone: '5555550100', otpPreSent: true, otpSendError: '' });
    expect(second).toBeNull();
  });

  test('ignores a handoff older than ten minutes', () => {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({ phone: '5555550100', otpPreSent: true, otpSendError: '', at: Date.now() - 11 * 60 * 1000 })
    );
    expect(consumeSignupOtpHandoff()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  test('ignores malformed or phone-less values', () => {
    sessionStorage.setItem(KEY, '{not json');
    expect(consumeSignupOtpHandoff()).toBeNull();

    sessionStorage.setItem(KEY, JSON.stringify({ otpPreSent: true, at: Date.now() }));
    expect(consumeSignupOtpHandoff()).toBeNull();
  });

  test('writing does not throw when storage is blocked', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() =>
      writeSignupOtpHandoff({ phone: '5555550100', otpPreSent: false, otpSendError: 'x' })
    ).not.toThrow();
  });
});
