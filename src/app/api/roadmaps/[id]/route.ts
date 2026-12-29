import { NextResponse } from 'next/server';
import { publicUserSelect, requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DESCRIPTION_MAX, TITLE_MAX, cleanText } from '@/lib/roadmap';

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const roadmap = await prisma.roadmap.findUnique({
      where: { id },
      include: {
        stages: { orderBy: { order: 'asc' } },
        items: {
          include: {
            addedBy: { select: publicUserSelect },
            book: {
              select: {
                id: true, isbn: true, title: true, authors: true, publisher: true, thumbnail: true,
                curationNotes: {
                  select: { id: true, note: true, curator: true, authorId: true, author: { select: publicUserSelect } },
                  orderBy: { createdAt: 'asc' },
                },
              },
            },
          },
          orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });
    if (!roadmap) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(roadmap);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '수준별 큐레이팅을 불러오지 못했습니다.' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    const body = await request.json();
    const title = cleanText(body.title, TITLE_MAX);
    if (!title) return NextResponse.json({ error: '이름을 입력해 주세요.' }, { status: 400 });

    await prisma.roadmap.update({
      where: { id: (await params).id },
      data: { title, description: cleanText(body.description, DESCRIPTION_MAX) || null },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '저장하지 못했습니다.' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;
    await prisma.roadmap.delete({ where: { id: (await params).id } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '삭제하지 못했습니다.' }, { status: 500 });
  }
}
