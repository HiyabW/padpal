import {
  availabilityFromCheck,
  formatUsernameHandle,
  normalizeUsernameInput,
} from './usernameAvailability';

describe('usernameAvailability helpers', () => {
  test('normalizeUsernameInput strips @ and illegal chars', () => {
    expect(normalizeUsernameInput('@Ada_1!')).toBe('ada_1');
    expect(normalizeUsernameInput('  hello  ')).toBe('hello');
  });

  test('availabilityFromCheck maps booleans to status', () => {
    expect(availabilityFromCheck(true)).toBe('available');
    expect(availabilityFromCheck(false)).toBe('taken');
  });

  test('formatUsernameHandle prepends a single @ for display', () => {
    expect(formatUsernameHandle('ada')).toBe('@ada');
    expect(formatUsernameHandle('@ada')).toBe('@ada');
    expect(formatUsernameHandle('')).toBe('');
  });
});
