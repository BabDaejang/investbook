import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getCurrentUser, isAdminUser, nicknameRequired, unauthorized } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { REASON_MAX, cleanText } from '@/lib/roadmap';

/** 도서를 담는다. 로그인 사용자 누구나 가능하며, 단계를 바로 정하는 것은 관리자만 할 수 있다. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    if (!user.nickname) return nicknameRequired();

    const { id: roadmapId } = await params;
    const body = await request.json();
    const bookId = cleanText(body.bookId, 100);

    let stageId: string | null = null;
    if (body.stageId && isAdminUser(user)) {
      const stage = await prisma.roadmapStage.findFirst({ where: { id: String(body.stageId), roadmapId } });
      if (!stage) return NextResponse.json({ error: '단계를 찾을 수 없습니다.' }, { status: 400 });
      stageId = stage.id;
    }

    const last = await prisma.roadmapItem.aggregate({ where: { roadmapId, stageId }, _max: { order: true } });
    const item = await prisma.roadmapItem.create({
      data: {
        roadmapId,
        bookId,
        stageId,
        order: (last._max.order ?? -1) + 1,
        reason: cleanText(body.reason, REASON_MAX),
        addedById: user.id,
      },
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') return NextResponse.json({ error: '이미 담긴 도서입니다.' }, { status: 409 });
      if (error.code === 'P2003') return NextResponse.json({ error: '대상을 찾을 수 없습니다.' }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json({ error: '도서를 담지 못했습니다.' }, { status: 500 });
  }
}
