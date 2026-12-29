import { NextResponse } from 'next/server';
import { canManage, forbidden, getCurrentUser, unauthorized } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { REASON_MAX, cleanText } from '@/lib/roadmap';

type Context = { params: Promise<{ itemId: string }> };

/** 담은 사람 본인 또는 관리자가 아니면 에러 응답을 반환한다. */
async function checkItemAccess(itemId: string) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const item = await prisma.roadmapItem.findUnique({ where: { id: itemId }, select: { addedById: true } });
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return canManage(user, item.addedById) ? null : forbidden('담은 사람과 관리자만 수정하거나 뺄 수 있습니다.');
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { itemId } = await params;
    const denied = await checkItemAccess(itemId);
    if (denied) return denied;

    const body = await request.json();
    await prisma.roadmapItem.update({
      where: { id: itemId },
      data: { reason: cleanText(body.reason, REASON_MAX) },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '선정 이유를 저장하지 못했습니다.' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { itemId } = await params;
    const denied = await checkItemAccess(itemId);
    if (denied) return denied;
    await prisma.roadmapItem.delete({ where: { id: itemId } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: '도서를 빼지 못했습니다.' }, { status: 500 });
  }
}
