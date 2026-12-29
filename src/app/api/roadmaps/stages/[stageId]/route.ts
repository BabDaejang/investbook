import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DESCRIPTION_MAX, TITLE_MAX, cleanText } from '@/lib/roadmap';

type Context = { params: Promise<{ stageId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    const body = await request.json();
    const title = cleanText(body.title, TITLE_MAX);
    if (!title) return NextResponse.json({ error: '단계 이름을 입력해 주세요.' }, { status: 400 });

    await prisma.roadmapStage.update({
      where: { id: (await params).stageId },
      data: { title, description: cleanText(body.description, DESCRIPTION_MAX) || null },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '단계를 저장하지 못했습니다.' }, { status: 500 });
  }
}

/** 단계를 지우면 담긴 도서는 삭제되지 않고 "단계 배정 대기"로 돌아간다. */
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    await prisma.roadmapStage.delete({ where: { id: (await params).stageId } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '단계를 삭제하지 못했습니다.' }, { status: 500 });
  }
}
