import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { MAX_STAGES, TITLE_MAX, cleanText } from '@/lib/roadmap';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    const { id: roadmapId } = await params;
    const stages = await prisma.roadmapStage.findMany({ where: { roadmapId }, orderBy: { order: 'asc' } });
    if (stages.length >= MAX_STAGES) {
      return NextResponse.json({ error: `단계는 ${MAX_STAGES}개까지 만들 수 있습니다.` }, { status: 400 });
    }

    const body = await request.json();
    const stage = await prisma.roadmapStage.create({
      data: {
        roadmapId,
        title: cleanText(body.title, TITLE_MAX) || '새 단계',
        order: (stages.at(-1)?.order ?? -1) + 1,
      },
    });
    return NextResponse.json(stage, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '단계를 추가하지 못했습니다.' }, { status: 500 });
  }
}
