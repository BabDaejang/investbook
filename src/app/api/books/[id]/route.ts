import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { fetchTOCFromAladin } from '@/lib/aladin';
import { canManage, forbidden, getCurrentUser, publicUserSelect, unauthorized } from '@/lib/auth';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const book = await prisma.book.findUnique({
      where: { id: resolvedParams.id },
      include: {
        categories: {
          include: { category: true }
        },
        registeredBy: { select: publicUserSelect },
        curationNotes: {
          include: { author: { select: publicUserSelect } },
          orderBy: { createdAt: 'desc' }
        }
      }
    });
    
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    return NextResponse.json(book);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch book' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();

    const resolvedParams = await params;
    const body = await request.json();
    const { categoryIds, toc, scrapeToc } = body;

    const existingBook = await prisma.book.findUnique({
      where: { id: resolvedParams.id },
      select: { isbn: true, toc: true, registeredById: true }
    });
    if (!existingBook) return NextResponse.json({ error: 'Book not found' }, { status: 404 });

    // 분류·목차 직접 수정은 등록자와 관리자만, 빈 목차 자동 수집은 로그인 사용자 누구나 가능
    if ((categoryIds !== undefined || toc !== undefined) && !canManage(user, existingBook.registeredById)) {
      return forbidden('등록한 사람과 관리자만 수정할 수 있습니다.');
    }

    const dataToUpdate: any = {};
    if (toc !== undefined) dataToUpdate.toc = toc;
    
    const hasToc = !!existingBook.toc && existingBook.toc !== '목차 정보가 없습니다.';
    if (scrapeToc && !hasToc) {
      if (existingBook.isbn) {
        console.log(`Dynamic scraping TOC for ISBN: ${existingBook.isbn}`);
        const scrapedToc = await fetchTOCFromAladin(existingBook.isbn);
        if (scrapedToc) {
          dataToUpdate.toc = scrapedToc;
        } else {
          dataToUpdate.toc = '목차 정보가 없습니다.';
        }
      }
    }
    
    if (categoryIds !== undefined) {
      dataToUpdate.categories = {
        deleteMany: {},
        create: categoryIds.map((id: string) => ({
          category: { connect: { id } }
        }))
      };
    }

    const book = await prisma.book.update({
      where: { id: resolvedParams.id },
      data: dataToUpdate,
      include: {
        categories: { include: { category: true } }
      }
    });
    return NextResponse.json(book);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to update book' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();

    const { id: bookId } = await params;
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      select: { registeredById: true }
    });
    if (!book) return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    if (!canManage(user, book.registeredById)) {
      return forbidden('등록한 사람과 관리자만 삭제할 수 있습니다.');
    }

    await prisma.book.delete({ where: { id: bookId } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to delete book' }, { status: 500 });
  }
}
