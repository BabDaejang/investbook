import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { setSessionCookie } from '@/lib/auth';
import { OAUTH_COOKIE, exchangeCodeForProfile, getRedirectUri, safeNextPath } from '@/lib/googleOAuth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const cookieStore = await cookies();
  const saved = cookieStore.get(OAUTH_COOKIE)?.value;
  cookieStore.delete(OAUTH_COOKIE);

  try {
    // 사용자가 구글 화면에서 취소한 경우
    if (searchParams.get('error')) return NextResponse.redirect(new URL('/', origin));

    const { state, next } = saved ? JSON.parse(saved) : { state: null, next: null };
    const code = searchParams.get('code');
    if (!code || !state || state !== searchParams.get('state')) {
      throw new Error('OAuth state mismatch');
    }

    const { sub, email } = await exchangeCodeForProfile(code, getRedirectUri(request));

    let user = await prisma.user.findUnique({ where: { googleId: sub } });
    if (user) {
      if (user.email !== email) {
        user = await prisma.user.update({ where: { id: user.id }, data: { email } });
      }
    } else {
      // 미리 만들어 둔 관리자 계정(googleId 없음)은 첫 로그인 때 연결한다.
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing?.googleId) throw new Error('Email is already linked to another Google account');
      user = existing
        ? await prisma.user.update({ where: { id: existing.id }, data: { googleId: sub } })
        : await prisma.user.create({ data: { googleId: sub, email } });
    }

    await setSessionCookie(user.id);
    return NextResponse.redirect(new URL(safeNextPath(next, origin), origin));
  } catch (error) {
    console.error('Google login failed:', error);
    return NextResponse.redirect(new URL('/?loginError=failed', origin));
  }
}
