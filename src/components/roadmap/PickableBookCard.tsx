'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useDraggable } from '@dnd-kit/core';
import { BookOpen, Plus } from 'lucide-react';
import { StageBadge } from '@/components/roadmap/StageBadge';
import { stageBookKey, type StageBook } from '@/hooks/useRoadmaps';
import { getHighResThumbnail } from '@/lib/bookImage';
import { stageColor } from '@/lib/roadmap';
import { cn } from '@/lib/utils';

export const BOOK_DRAG_PREFIX = 'book:';

interface PickableBookCardProps {
  book: StageBook;
  /** 이미 담긴 단계의 순서. 배정 대기는 -1, 담기지 않았으면 null */
  stageIndex: number | null;
  activeIndex: number;
  onPick: () => void;
}

/** 큐레이팅 편집 중의 서재 도서. 누르면 선택한 단계에 담기고, 끌어서 원하는 단계에 놓을 수도 있다. */
export function PickableBookCard({ book, stageIndex, activeIndex, onPick }: PickableBookCardProps) {
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: BOOK_DRAG_PREFIX + stageBookKey(book), data: { book } });
  const isInActive = stageIndex === activeIndex;

  return (
    <div
      ref={setNodeRef}
      // 키보드로는 카드를 눌러 담으므로 끌기는 마우스와 터치에만 연결한다
      onMouseDown={(e) => listeners?.onMouseDown?.(e)}
      onTouchStart={(e) => listeners?.onTouchStart?.(e)}
      data-book={book.title}
      className={cn(
        'group relative flex h-full cursor-grab touch-manipulation select-none flex-col gap-2 rounded-xl border bg-card p-2.5 shadow-sm transition-shadow hover:border-slate-400 hover:shadow-md',
        isDragging && 'opacity-40'
      )}
    >
      <button
        type="button"
        onClick={onPick}
        aria-label={isInActive ? `${book.title}, ${activeIndex + 1}단계에 담김` : `${book.title}, ${activeIndex + 1}단계에 담기`}
        className="absolute inset-0 cursor-[inherit] rounded-xl"
      />
      <div className="pointer-events-none relative aspect-[3/4] w-full overflow-hidden rounded-md bg-slate-100">
        {book.thumbnail ? (
          <Image src={getHighResThumbnail(book.thumbnail)} alt="" fill draggable={false} className={cn('object-cover', stageIndex !== null && 'opacity-60')} sizes="180px" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center"><BookOpen className="h-8 w-8 text-slate-300" /></span>
        )}
        {stageIndex !== null && <StageBadge index={stageIndex} className="absolute left-1.5 top-1.5 shadow" />}
        {!isInActive && (
          <span
            className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 py-1.5 text-xs font-semibold text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
            style={{ backgroundColor: stageColor(activeIndex) }}
          >
            <Plus className="h-3.5 w-3.5" /> {activeIndex + 1}단계에 {stageIndex === null ? '담기' : '옮기기'}
          </span>
        )}
      </div>
      <div className="pointer-events-none flex flex-1 flex-col gap-0.5">
        <h3 className="line-clamp-2 text-sm font-semibold leading-tight text-slate-800">{book.title}</h3>
        <p className="line-clamp-1 text-xs text-slate-500">{book.authors.join(', ')}</p>
        {book.id ? (
          <Link href={`/books/${book.id}`} target="_blank" draggable={false} className="pointer-events-auto relative mt-auto w-fit pt-1 text-[11px] text-slate-400 hover:text-slate-700 hover:underline">
            상세 보기
          </Link>
        ) : (
          <span className="mt-auto pt-1 text-[11px] font-medium text-blue-600">새 도서 · 담으면 서재에도 등록</span>
        )}
      </div>
    </div>
  );
}
