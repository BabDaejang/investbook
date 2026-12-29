import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { SHARE_IMAGE_SIZE, bookImagePath } from '@/lib/share';

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params;

  try {
    const book = await prisma.book.findUnique({
      where: { id },
      include: { curationNotes: { select: { note: true }, orderBy: { createdAt: 'desc' } } },
    });
    if (!book) return {};

    let authors = '';
    try {
      authors = JSON.parse(book.authors || '[]').join(', ');
    } catch {
      authors = '';
    }

    const description =
      [authors, book.publisher].filter(Boolean).join(' · ') ||
      book.description?.slice(0, 100) ||
      '도서 상세 정보';

    return {
      title: book.title,
      description,
      openGraph: {
        type: 'article',
        title: book.title,
        description,
        images: [{ url: bookImagePath(book), ...SHARE_IMAGE_SIZE }],
      },
    };
  } catch {
    return {};
  }
}

export default function BookDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
