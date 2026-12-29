'use client';

import type { ReactNode, Ref } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUiStore } from '@/store/uiStore';

const SORT_OPTIONS = [
  { value: 'createdAt_desc', label: '최신 추가순' },
  { value: 'publishedDate_desc', label: '최신 출간일순' },
  { value: 'title_asc', label: '제목순' },
];

interface LibraryToolbarProps {
  /** 불러오는 중이면 undefined */
  count?: number;
  placeholder?: string;
  inputRef?: Ref<HTMLInputElement>;
  /** 권수 옆에 덧붙일 내용 */
  children?: ReactNode;
}

/** 연구회 서재 제목, 검색창, 정렬. 메인 화면과 큐레이팅 편집 화면이 함께 쓴다. */
export function LibraryToolbar({ count, placeholder = '연구회 서재 등록 도서 검색', inputRef, children }: LibraryToolbarProps) {
  const { searchQuery, setSearchQuery, sortBy, setSortBy } = useUiStore();

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <h1 className="text-xl font-bold tracking-tight text-slate-800 shrink-0">연구회 서재</h1>
      <div className="relative flex-1 min-w-[220px] max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          ref={inputRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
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
      {count !== undefined && (
        <span className="text-xs text-slate-400 whitespace-nowrap" aria-live="polite">{count}권</span>
      )}
      {children}
      <div className="flex items-center gap-2 ml-auto">
        <span className="text-xs text-slate-400 whitespace-nowrap">정렬:</span>
        <Select items={SORT_OPTIONS} value={sortBy} onValueChange={(val) => val && setSortBy(val)}>
          <SelectTrigger className="w-[125px] h-8 text-xs rounded-lg border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors">
            <SelectValue placeholder="정렬 기준" />
          </SelectTrigger>
          <SelectContent className="text-xs">
            {SORT_OPTIONS.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
