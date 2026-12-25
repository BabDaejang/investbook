import type { NextRequest } from 'next/server';

export const OAUTH_COOKIE = 'oauth_state';

export function getRedirectUri(request: NextRequest) {
  return `${request.nextUrl.origin}/api/auth/callback`;
}

/** 로그인 후 돌아갈 경로. 외부 주소로의 이동을 막기 위해 같은 출처만 허용한다. */
export function safeNextPath(next: string | null | undefined, origin: string): string {
  if (!next) return '/';
  try {
    const url = new URL(next, origin);
    return url.origin === origin ? `${url.pathname}${url.search}` : '/';
  } catch {
    return '/';
  }
}

interface GoogleProfile {
  sub: string;
  email: string;
}

export async function exchangeCodeForProfile(code: string, redirectUri: string): Promise<GoogleProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Google token exchange failed: ${res.status} ${await res.text()}`);

  // ID 토큰을 구글 서버에서 TLS로 직접 받았으므로 서명 대신 클레임만 확인한다.
  const { id_token } = await res.json();
  const claims = JSON.parse(Buffer.from(id_token.split('.')[1], 'base64url').toString('utf8'));
  const validIssuer = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com';
  if (!validIssuer || claims.aud !== clientId || !(claims.exp > Date.now() / 1000)) {
    throw new Error('Invalid Google ID token claims');
  }
  if (!claims.sub || !claims.email || claims.email_verified !== true) {
    throw new Error('Google account has no verified email');
  }
  return { sub: claims.sub, email: String(claims.email).toLowerCase() };
}
