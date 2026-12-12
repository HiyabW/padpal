import {
  THEME_EVENT,
  THEME_STORAGE_KEY,
  applyServerTheme,
  applyTheme,
  normalizeTheme,
  readStoredTheme,
  themeRevision,
} from './themeMode';

afterEach(() => {
  localStorage.clear();
  jest.restoreAllMocks();
});

describe('themeMode', () => {
  test('normalizeTheme defaults anything but light to dark', () => {
    expect(normalizeTheme('light')).toBe('light');
    expect(normalizeTheme('dark')).toBe('dark');
    expect(normalizeTheme('blue')).toBe('dark');
    expect(normalizeTheme(undefined)).toBe('dark');
  });

  test('applyTheme updates the document, storage and listeners', () => {
    // Arrange
    const listener = jest.fn();
    window.addEventListener(THEME_EVENT, listener);

    // Act
    const applied = applyTheme('light');

    // Assert
    expect(applied).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe('light');
    window.removeEventListener(THEME_EVENT, listener);
  });

  test('readStoredTheme falls back to dark when storage is blocked', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(readStoredTheme()).toBe('dark');
  });

  test('applyServerTheme applies the server value when nothing changed locally', () => {
    applyTheme('dark');
    applyServerTheme('light', themeRevision());
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  test('applyServerTheme ignores a stale response after a local change', () => {
    // Arrange
    applyTheme('dark');
    const revisionAtRequest = themeRevision();
    applyTheme('light');

    // Act
    applyServerTheme('dark', revisionAtRequest);

    // Assert
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  test('applyServerTheme ignores unknown values', () => {
    applyTheme('light');
    applyServerTheme('sepia', themeRevision());
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
