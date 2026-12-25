import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { baseCookieOptions } from '@/lib/auth';
import { OAUTH_COOKIE, getRedirectUri, safeNextPath } from '@/lib/googleOAuth';

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.redirect(new URL('/?loginError=config', origin));
  }

  const state = crypto.randomBytes(24).toString('base64url');
  const next = safeNextPath(searchParams.get('next'), origin);

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri(request),
    response_type: 'code',
    scope: 'openid email',
    state,
    prompt: 'select_account',
  }).toString();

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(OAUTH_COOKIE, JSON.stringify({ state, next }), {
    ...baseCookieOptions,
    maxAge: 60 * 10,
  });
  return response;
}
