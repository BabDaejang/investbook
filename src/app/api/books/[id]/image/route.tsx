import { parseAuthors } from '@/lib/librarySearch';
import { prisma } from '@/lib/prisma';
import { SITE_LABEL, bookShareExcerpt } from '@/lib/share';
import { loadCover, shareImageResponse } from '@/lib/shareImage';

const COVER = { width: 360, height: 518 };

/** 도서 링크를 공유할 때 쓰는 썸네일. 상세 화면처럼 표지 옆에 제목과 메모(없으면 책 소개)를 보여준다. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const book = await prisma.book.findUnique({
      where: { id },
      select: {
        title: true, authors: true, publisher: true, thumbnail: true, description: true,
        curationNotes: { select: { note: true }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!book) return new Response('Not found', { status: 404 });

    const cover = await loadCover(book.thumbnail);
    const byline = [parseAuthors(book.authors).join(', '), book.publisher].filter(Boolean).join(' · ');
    const excerpt = bookShareExcerpt(book);

    return shareImageResponse(
      <div style={{ display: 'flex', alignItems: 'center', gap: 52, width: '100%', height: '100%', padding: 56, background: '#F8FAFC', fontFamily: 'Pretendard' }}>
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img src={cover} width={COVER.width} height={COVER.height} style={{ objectFit: 'cover', borderRadius: 12, boxShadow: '0 8px 24px rgba(15, 23, 42, 0.2)' }} />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', ...COVER, padding: 28, borderRadius: 12, background: '#E2E8F0', color: '#475569', fontSize: 34 }}>
            <div style={{ display: 'block', width: '100%', textAlign: 'center', lineClamp: 6 }}>{book.title}</div>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ display: 'flex', fontSize: 24, color: '#64748B' }}>{SITE_LABEL}</div>
          <div style={{ display: 'block', marginTop: 12, fontSize: 52, lineHeight: 1.25, color: '#0F172A', wordBreak: 'keep-all', lineClamp: 3 }}>{book.title}</div>
          <div style={{ display: 'block', marginTop: 12, fontSize: 28, color: '#475569', lineClamp: 1 }}>{byline}</div>
          {excerpt.text && (
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 30, paddingLeft: 22, borderLeft: '5px solid #1D4ED8' }}>
              <div style={{ display: 'flex', fontSize: 23, color: '#1D4ED8' }}>{excerpt.label}</div>
              <div style={{ display: 'block', marginTop: 8, fontSize: 28, lineHeight: 1.5, color: '#334155', lineClamp: 4 }}>{excerpt.text}</div>
            </div>
          )}
        </div>
      </div>,
      !!cover || !book.thumbnail
    );
  } catch (error) {
    console.error(error);
    return new Response('Failed to generate the image', { status: 500 });
  }
}
