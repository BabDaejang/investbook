import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

interface Column {
  stageId: string | null;
  itemIds: string[];
}

function isColumn(value: unknown): value is Column {
  const { stageId, itemIds } = (value ?? {}) as Partial<Column>;
  return (
    (stageId === null || typeof stageId === 'string') &&
    Array.isArray(itemIds) &&
    itemIds.every((id: unknown) => typeof id === 'string')
  );
}

/** 바뀐 단계들의 도서 배치와 순서를 저장한다. */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const denied = await requireAdmin();
    if (denied) return denied;

    const { id: roadmapId } = await params;
    const { columns } = await request.json();
    if (!Array.isArray(columns) || !columns.every(isColumn)) {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    }

    const stageIds = columns.flatMap((c) => (c.stageId ? [c.stageId] : []));
    const found = await prisma.roadmapStage.count({ where: { roadmapId, id: { in: stageIds } } });
    if (found !== new Set(stageIds).size) {
      return NextResponse.json({ error: '삭제된 단계입니다. 새로고침해 주세요.' }, { status: 409 });
    }

    await prisma.$transaction(
      columns.flatMap(({ stageId, itemIds }) =>
        itemIds.map((id, order) =>
          prisma.roadmapItem.updateMany({ where: { id, roadmapId }, data: { stageId, order } })
        )
      )
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '배치를 저장하지 못했습니다.' }, { status: 500 });
  }
}
