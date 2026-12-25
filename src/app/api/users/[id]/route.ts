import { NextResponse } from 'next/server';
import { publicUserSelect } from '@/lib/auth';
import { bookListInclude } from '@/lib/bookQuery';
import { prisma } from '@/lib/prisma';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        ...publicUserSelect,
        books: { include: bookListInclude, orderBy: { createdAt: 'desc' } },
        favorites: {
          select: { book: { include: bookListInclude } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { favorites, ...rest } = user;
    return NextResponse.json({ ...rest, favoriteBooks: favorites.map((f) => f.book) });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}
