import { describe, expect, it } from 'vitest';
import { authUrl } from './auth-url';

const page = (origin: string) => new URL(origin);

describe('authUrl', () => {
  const API = 'https://api-production.up.railway.app';

  it("uses the app's own address while the API is on another site", () => {
    expect(authUrl(`${API}/api/v1/auth/refresh`, page('https://app.vercel.app'))).toBe(
      'https://app.vercel.app/api/v1/auth/refresh',
    );
  });

  it('goes straight to the API on the same domain', () => {
    const url = 'https://api.elearner.lk/api/v1/auth/refresh';
    expect(authUrl(url, page('https://elearner.lk'))).toBe(url);
    expect(authUrl(url, page('https://tutor.elearner.lk'))).toBe(url);
    const local = 'http://localhost:3000/api/v1/auth/refresh';
    expect(authUrl(local, page('http://localhost:5173'))).toBe(local);
  });

  it('leaves every other call alone', () => {
    const url = `${API}/api/v1/public/courses?page=1`;
    expect(authUrl(url, page('https://app.vercel.app'))).toBe(url);
  });

  it('changes nothing on the server', () => {
    const url = `${API}/api/v1/auth/refresh`;
    expect(authUrl(url, undefined)).toBe(url);
  });
});
