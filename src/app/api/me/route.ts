import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getCurrentUser, isAdminUser, unauthorized } from '@/lib/auth';
import { normalizeNickname, validateNickname } from '@/lib/nickname';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ user: null, favoriteBookIds: [] });

    const favorites = await prisma.favorite.findMany({
      where: { userId: user.id },
      select: { bookId: true },
    });
    return NextResponse.json({
      user: { id: user.id, nickname: user.nickname, email: user.email, isAdmin: isAdminUser(user) },
      favoriteBookIds: favorites.map((f) => f.bookId),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch current user' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();

    const nickname = normalizeNickname((await request.json()).nickname);
    const invalid = validateNickname(nickname, isAdminUser(user));
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

    const taken = await prisma.user.findFirst({
      where: { nickname: { equals: nickname, mode: 'insensitive' }, NOT: { id: user.id } },
      select: { id: true },
    });
    if (taken) return NextResponse.json({ error: '이미 사용 중인 닉네임입니다.' }, { status: 409 });

    await prisma.user.update({ where: { id: user.id }, data: { nickname } });
    return NextResponse.json({ nickname });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: '이미 사용 중인 닉네임입니다.' }, { status: 409 });
    }
    console.error(error);
    return NextResponse.json({ error: '닉네임 저장에 실패했습니다.' }, { status: 500 });
  }
}
