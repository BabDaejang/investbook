import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getCurrentUser, unauthorized } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Context = { params: Promise<{ id: string }> };

export async function PUT(_request: Request, { params }: Context) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    const key = { userId: user.id, bookId: (await params).id };
    await prisma.favorite.upsert({ where: { userId_bookId: key }, create: key, update: {} });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // 동시에 두 번 눌린 경우: 이미 등록되어 있으므로 성공으로 처리
      if (error.code === 'P2002') return new NextResponse(null, { status: 204 });
      if (error.code === 'P2003') return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Failed to add favorite' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    await prisma.favorite.deleteMany({ where: { userId: user.id, bookId: (await params).id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to remove favorite' }, { status: 500 });
  }
}
