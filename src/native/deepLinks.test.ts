import { PUBLIC_WEB_ORIGIN, registerUniversalLinkHandler, shareOrigin, universalLinkToPath } from './deepLinks';

describe('universalLinkToPath', () => {
  it('routes shared profile links', () => {
    expect(universalLinkToPath(`${PUBLIC_WEB_ORIGIN}/viewProfile?id=abc123`)).toBe('/viewProfile?id=abc123');
    expect(universalLinkToPath(`${PUBLIC_WEB_ORIGIN}/viewProfile/?id=abc`)).toBe('/viewProfile?id=abc');
  });

  it('ignores other hosts, schemes and paths', () => {
    expect(universalLinkToPath('https://evil.example/viewProfile?id=1')).toBeNull();
    expect(universalLinkToPath('http://padpal-web.vercel.app/viewProfile?id=1')).toBeNull();
    expect(universalLinkToPath(`${PUBLIC_WEB_ORIGIN}/chat`)).toBeNull();
    expect(universalLinkToPath('not a url')).toBeNull();
  });
});

describe('shareOrigin', () => {
  it('uses the public web origin in the native app', () => {
    expect(shareOrigin(true)).toBe(PUBLIC_WEB_ORIGIN);
    expect(shareOrigin(false)).toBe(window.location.origin);
  });
});

describe('registerUniversalLinkHandler', () => {
  it('navigates to the profile and unregisters', () => {
    const navigate = jest.fn();
    const unregister = registerUniversalLinkHandler(navigate);
    expect(window.__padpalOpenUrl?.(`${PUBLIC_WEB_ORIGIN}/viewProfile?id=x`)).toBe(true);
    expect(window.__padpalOpenUrl?.(`${PUBLIC_WEB_ORIGIN}/chat`)).toBe(true);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/viewProfile?id=x');
    unregister();
    expect(window.__padpalOpenUrl).toBeUndefined();
  });
});
