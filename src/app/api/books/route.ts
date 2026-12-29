import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getCurrentUser, nicknameRequired, unauthorized } from '@/lib/auth';
import { bookListInclude } from '@/lib/bookQuery';
import { prisma } from '@/lib/prisma';
import { fetchTOCFromAladin } from '@/lib/aladin';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const categoryIds = searchParams.get('categoryIds');
  const sort = searchParams.get('sort');
  const q = searchParams.get('q');

  let orderBy: any = { createdAt: 'desc' };
  if (sort === 'publishedDate_desc') orderBy = { publishedDate: 'desc' };
  else if (sort === 'title_asc') orderBy = { title: 'asc' };

  try {
    // AND 조건을 위해 categoryIds가 콤마로 구분되어 들어올 경우 처리
    const categoryIdArray = categoryIds ? categoryIds.split(',') : [];
    
    // AND 로직: 모든 선택된 카테고리를 포함해야 함
    const categoryFilters = categoryIdArray.map(id => ({
      categories: {
        some: { categoryId: id }
      }
    }));

    const books = await prisma.book.findMany({
      where: {
        ...(q ? { title: { contains: q } } : {}),
        ...(categoryFilters.length > 0 ? { AND: categoryFilters } : {}),
      },
      include: bookListInclude,
      orderBy,
    });
    return NextResponse.json(books);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch books' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return unauthorized();
    if (!user.nickname) return nicknameRequired();

    const body = await request.json();
    const { isbn13, title, authors, publisher, publishedDate, description, thumbnail, naverUrl, categoryIds, note, toc, roadmapIds } = body;
    const trimmedNote = typeof note === 'string' ? note.trim() : '';

    // 알라딘에서 목차(TOC) 정보 자동 스크래핑 시도
    let finalToc = toc;
    if (!finalToc && isbn13) {
      console.log(`Attempting to automatically scrape TOC for ISBN ${isbn13} (${title})...`);
      const scrapedToc = await fetchTOCFromAladin(isbn13);
      if (scrapedToc) {
        finalToc = scrapedToc;
      }
    }

    const book = await prisma.book.create({
      data: {
        isbn: isbn13 || null, // ISBN이 없는 도서끼리 중복으로 처리되지 않도록 null로 저장
        title,
        authors: JSON.stringify(authors || []),
        publisher,
        publishedDate,
        description,
        thumbnail,
        // 화면에서 window.open으로 열리므로 http(s) 주소만 저장한다
        naverUrl: /^https?:\/\//i.test(naverUrl) ? naverUrl : null,
        toc: finalToc,
        registeredById: user.id,
        // 등록하면서 고른 수준별 큐레이팅에는 단계 배정 대기 상태로 담는다
        roadmapItems: {
          create: (roadmapIds || []).map((roadmapId: string) => ({ roadmapId, addedById: user.id }))
        },
        categories: {
          create: (categoryIds || []).map((id: string) => ({
            category: { connect: { id } }
          }))
        },
        ...(trimmedNote ? {
          curationNotes: {
            create: {
              note: trimmedNote,
              curator: user.nickname,
              authorId: user.id
            }
          }
        } : {})
      },
      include: bookListInclude
    });
    return NextResponse.json(book, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: '이미 서재에 등록된 도서입니다.' }, { status: 409 });
    }
    console.error(error);
    return NextResponse.json({ error: '도서 등록에 실패했습니다.' }, { status: 500 });
  }
}

