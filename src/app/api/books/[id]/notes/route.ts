import { NextResponse } from 'next/server';
import { getCurrentUser, nicknameRequired, unauthorized } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    if (!user.nickname) return nicknameRequired();

    const resolvedParams = await params;
    const body = await request.json();
    const note = typeof body.note === 'string' ? body.note.trim() : '';

    if (!note) {
      return NextResponse.json({ error: '메모 내용을 입력해 주세요.' }, { status: 400 });
    }

    const curationNote = await prisma.curationNote.create({
      data: {
        bookId: resolvedParams.id,
        curator: user.nickname,
        authorId: user.id,
        note,
      },
    });

    return NextResponse.json(curationNote, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to create curation note' }, { status: 500 });
  }
}
