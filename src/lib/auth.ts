import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { User } from '@prisma/client';
import { prisma } from '@/lib/prisma';

const SESSION_COOKIE = 'session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30일

const isProduction = process.env.NODE_ENV === 'production';

export const baseCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/',
};

/** 서명 키. SESSION_SECRET이 없으면 구글 클라이언트 보안 비밀번호에서 파생한다. 둘 다 없으면 세션을 만들지 않는다. */
function getSessionKey(): string | null {
  return process.env.SESSION_SECRET || process.env.GOOGLE_CLIENT_SECRET || null;
}

function sign(payload: string, key: string) {
  return crypto.createHmac('sha256', key).update(`session:${payload}`).digest('base64url');
}

export function createSessionToken(userId: string): string {
  const key = getSessionKey();
  if (!key) throw new Error('SESSION_SECRET or GOOGLE_CLIENT_SECRET is required');
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + SESSION_MAX_AGE}`;
  return `${payload}.${sign(payload, key)}`;
}

function readSessionToken(token: string): string | null {
  const key = getSessionKey();
  if (!key) return null;
  const [userId, expires, signature] = token.split('.');
  if (!userId || !expires || !signature) return null;

  const expected = Buffer.from(sign(`${userId}.${expires}`, key));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
  if (!(Number(expires) > Date.now() / 1000)) return null;
  return userId;
}

export async function setSessionCookie(userId: string) {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(userId), {
    ...baseCookieOptions,
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const userId = token ? readSessionToken(token) : null;
  return userId ? prisma.user.findUnique({ where: { id: userId } }) : null;
}

/** 관리자 여부는 환경변수 ADMIN_EMAILS(쉼표 구분)에 있는 구글 이메일인지로 판단한다. */
export function isAdminUser(user: Pick<User, 'email'>): boolean {
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(user.email.toLowerCase());
}

/** 본인이 등록/작성한 항목이거나 관리자이면 수정·삭제할 수 있다. */
export function canManage(user: User, ownerId: string | null): boolean {
  return user.id === ownerId || isAdminUser(user);
}

export const unauthorized = () =>
  NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });

export const forbidden = (error = '권한이 없습니다.') =>
  NextResponse.json({ error }, { status: 403 });

export const nicknameRequired = () => forbidden('닉네임을 먼저 설정해 주세요.');

/** 관리자가 아니면 에러 응답을, 관리자이면 null을 반환한다. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  return isAdminUser(user) ? null : forbidden('관리자만 분류를 관리할 수 있습니다.');
}

/** 외부로 나가도 되는 사용자 정보. 이메일은 포함하지 않는다. */
export const publicUserSelect = { id: true, nickname: true } as const;
