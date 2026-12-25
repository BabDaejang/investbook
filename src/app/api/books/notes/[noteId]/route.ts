import { NextResponse } from 'next/server';
import { canManage, forbidden, getCurrentUser, unauthorized } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Context = { params: Promise<{ noteId: string }> };

/** 작성자 본인 또는 관리자가 아니면 에러 응답을 반환한다. */
async function checkNoteAccess(noteId: string) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  const existing = await prisma.curationNote.findUnique({
    where: { id: noteId },
    select: { authorId: true },
  });
  if (!existing) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
  if (!canManage(user, existing.authorId)) {
    return forbidden('작성자와 관리자만 수정하거나 삭제할 수 있습니다.');
  }
  return null;
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { noteId } = await params;
    const denied = await checkNoteAccess(noteId);
    if (denied) return denied;

    const body = await request.json();
    const note = typeof body.note === 'string' ? body.note.trim() : '';
    if (!note) return NextResponse.json({ error: '메모 내용을 입력해 주세요.' }, { status: 400 });

    const curationNote = await prisma.curationNote.update({ where: { id: noteId }, data: { note } });
    return NextResponse.json(curationNote);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to update curation note' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { noteId } = await params;
    const denied = await checkNoteAccess(noteId);
    if (denied) return denied;

    await prisma.curationNote.delete({ where: { id: noteId } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to delete curation note' }, { status: 500 });
  }
}
