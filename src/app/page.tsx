'use client';

import Link from 'next/link';
import { useDeferredValue, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { BookGrid } from '@/components/book/BookGrid';
import { LibraryToolbar } from '@/components/book/LibraryToolbar';
import { useBooks } from '@/hooks/useBooks';
import { useRoadmaps } from '@/hooks/useRoadmaps';
import { filterLibraryBooks } from '@/lib/librarySearch';
import { useUiStore } from '@/store/uiStore';

export default function Home() {
  const { selectedCategories, searchQuery, sortBy } = useUiStore();

  const { data: books, isLoading } = useBooks({
    categoryIds: selectedCategories,
    sort: sortBy
  });

  const { data: roadmaps } = useRoadmaps();

  const deferredQuery = useDeferredValue(searchQuery);
  const visibleBooks = useMemo(() => filterLibraryBooks<any>(books || [], deferredQuery), [books, deferredQuery]);

  return (
    <AppShell>
      {/* 메인 콘텐츠 영역: 카드 스타일 유지 */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden p-5">
        <div className="flex-1 flex flex-col bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 overflow-y-auto min-h-0">
          {/* 모바일에는 왼쪽 메뉴가 없으므로 여기서 연결한다 */}
          {!!roadmaps?.length && (
            <nav aria-label="수준별 큐레이팅" className="md:hidden flex shrink-0 items-center gap-2 overflow-x-auto mb-4 pb-1 text-xs">
              <Link href="/roadmaps" className="shrink-0 font-semibold text-slate-600">수준별 큐레이팅</Link>
              {roadmaps.map((r) => (
                <Link key={r.id} href={`/roadmaps/${r.id}`} className="shrink-0 rounded-full border bg-slate-50 px-3 py-1 text-slate-700">{r.title}</Link>
              ))}
            </nav>
          )}
          <div className="mb-6">
            <LibraryToolbar count={isLoading ? undefined : visibleBooks.length} />
          </div>

          <div className="flex-1">
            <BookGrid books={visibleBooks} isLoading={isLoading} />
          </div>
        </div>
      </main>
    </AppShell>
  );
}
