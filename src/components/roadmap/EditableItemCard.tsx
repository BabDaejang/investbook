'use client';

import Image from 'next/image';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { BookOpen, GripVertical, Loader2, X } from 'lucide-react';
import { isPendingItem, useRemoveRoadmapItem, type RoadmapItem } from '@/hooks/useRoadmaps';
import { getHighResThumbnail } from '@/lib/bookImage';
import { cn } from '@/lib/utils';

export function MiniCover({ thumbnail }: { thumbnail: string | null }) {
  return (
    <span className="relative block h-14 w-[42px] shrink-0 overflow-hidden rounded border bg-slate-100">
      {thumbnail ? (
        <Image src={getHighResThumbnail(thumbnail)} alt="" fill draggable={false} className="object-cover" sizes="42px" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center"><BookOpen className="h-4 w-4 text-slate-300" /></span>
      )}
    </span>
  );
}

interface EditableItemCardProps {
  item: RoadmapItem;
  /** 끌어온 카드가 이 카드의 위나 아래에 놓일 때 표시선을 그린다 */
  dropSide: 'before' | 'after' | null;
  dropColor: string;
  onOpenNotes: () => void;
}

/** 단계에 담긴 도서. 카드 아무 곳이나 잡고 끌어 옮긴다. 키보드로는 손잡이에서 스페이스 키로 옮긴다. */
export function EditableItemCard({ item, dropSide, dropColor, onOpenNotes }: EditableItemCardProps) {
  const isPending = isPendingItem(item);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: isPending,
  });
  const removeItem = useRemoveRoadmapItem();
  const { book } = item;
  const notes = book.curationNotes;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      data-item={book.title}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'group/item relative flex cursor-grab touch-manipulation select-none items-center gap-2 rounded-lg border border-slate-200 bg-white py-1.5 pl-1 pr-1.5 hover:border-slate-400',
        isDragging && 'opacity-40',
        isPending && 'cursor-default opacity-70'
      )}
    >
      {dropSide && (
        <span
          aria-hidden="true"
          className={cn('absolute inset-x-0 z-10 h-1 rounded-full', dropSide === 'before' ? '-top-1' : '-bottom-1')}
          style={{ backgroundColor: dropColor }}
        />
      )}
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        aria-label={`${book.title} 옮기기`}
        className="flex shrink-0 cursor-grab items-center self-stretch rounded text-slate-300 group-hover/item:text-slate-500"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <MiniCover thumbnail={book.thumbnail} />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900">{book.title}</h3>
        {isPending ? (
          <p className="mt-0.5 text-xs text-slate-500">담는 중</p>
        ) : (
          <button
            type="button"
            onClick={onOpenNotes}
            aria-label={`${book.title} 큐레이션 메모 ${notes.length}개`}
            className={cn('mt-0.5 block max-w-full truncate text-xs hover:underline', notes.length > 0 ? 'text-slate-500' : 'text-blue-600')}
          >
            {notes.length > 0 ? `메모 ${notes.length} · ${notes[notes.length - 1].note}` : '메모 추가'}
          </button>
        )}
      </div>
      {isPending ? (
        <Loader2 className="mr-1 h-4 w-4 shrink-0 animate-spin text-slate-400" />
      ) : (
        <button
          type="button"
          onClick={() => confirm(`'${book.title}'을(를) 이 목록에서 뺄까요? 서재에서는 삭제되지 않습니다.`) && removeItem.mutate(item.id)}
          aria-label={`${book.title} 목록에서 빼기`}
          title="목록에서 빼기"
          className="shrink-0 self-start rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-600 group-hover/item:text-slate-500"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
