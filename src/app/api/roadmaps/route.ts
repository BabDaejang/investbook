import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DEFAULT_STAGE_TITLES, DESCRIPTION_MAX, TITLE_MAX, cleanText } from '@/lib/roadmap';

export async function GET() {
  try {
    const roadmaps = await prisma.roadmap.findMany({
      include: {
        stages: { orderBy: { order: 'asc' } },
        items: {
          select: { id: true, bookId: true, stageId: true, addedById: true },
          orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json(roadmaps);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '수준별 큐레이팅을 불러오지 못했습니다.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    const body = await request.json();
    const title = cleanText(body.title, TITLE_MAX);
    if (!title) return NextResponse.json({ error: '이름을 입력해 주세요.' }, { status: 400 });

    const roadmap = await prisma.roadmap.create({
      data: {
        title,
        description: cleanText(body.description, DESCRIPTION_MAX) || null,
        stages: { create: DEFAULT_STAGE_TITLES.map((stageTitle, order) => ({ title: stageTitle, order })) },
      },
    });
    return NextResponse.json(roadmap, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '만들지 못했습니다.' }, { status: 500 });
  }
}
