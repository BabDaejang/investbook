'use client';

import Link from 'next/link';
import { useDeferredValue, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { BookGrid } from '@/components/book/BookGrid';
import { Input } from '@/components/ui/input';
import { useBooks } from '@/hooks/useBooks';
import { useRoadmaps } from '@/hooks/useRoadmaps';
import { filterLibraryBooks } from '@/lib/librarySearch';
import { useUiStore } from '@/store/uiStore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function Home() {
  const {
    selectedCategories,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
  } = useUiStore();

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
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 mb-6">
            <h1 className="text-xl font-bold tracking-tight text-slate-800 shrink-0">연구회 서재</h1>
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="연구회 서재 등록 도서 검색"
                aria-label="연구회 서재 등록 도서 검색"
                title="제목, 저자, 분류, 키워드, 등록자로 검색"
                className="h-9 pl-9 pr-9 text-sm bg-slate-50 border-slate-200 focus-visible:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="검색어 지우기"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {!isLoading && (
              <span className="text-xs text-slate-400 whitespace-nowrap" aria-live="polite">{visibleBooks.length}권</span>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-slate-400 whitespace-nowrap">정렬:</span>
              <Select value={sortBy} onValueChange={(val) => val && setSortBy(val)}>
                <SelectTrigger className="w-[125px] h-8 text-xs rounded-lg border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                  <SelectValue placeholder="정렬 기준" />
                </SelectTrigger>
                <SelectContent className="text-xs">
                  <SelectItem value="createdAt_desc">최신 추가순</SelectItem>
                  <SelectItem value="publishedDate_desc">최신 출간일순</SelectItem>
                  <SelectItem value="title_asc">제목순</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex-1">
            <BookGrid books={visibleBooks} isLoading={isLoading} />
          </div>
        </div>
      </main>
    </AppShell>
  );
}
