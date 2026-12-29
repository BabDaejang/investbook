'use client';

import Image from 'next/image';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { BookOpen, GripVertical, X } from 'lucide-react';
import { useRemoveRoadmapItem, type RoadmapItem, type RoadmapStage } from '@/hooks/useRoadmaps';
import { getHighResThumbnail } from '@/lib/bookImage';
import { stageColor } from '@/lib/roadmap';
import { cn } from '@/lib/utils';

/** 편집용 카드의 내용. 끌고 있는 동안 포인터를 따라다니는 카드에도 쓴다. */
export function ItemCardBody({ item, handle, children }: { item: RoadmapItem; handle?: React.ReactNode; children?: React.ReactNode }) {
  const { book } = item;
  return (
    <div className="flex select-none gap-2.5 p-2.5">
      {handle ?? <GripVertical className="h-5 w-5 shrink-0 self-center text-slate-400" />}
      <div className="relative h-[72px] w-[54px] shrink-0 overflow-hidden rounded border bg-slate-100">
        {book.thumbnail ? (
          <Image src={getHighResThumbnail(book.thumbnail)} alt="" fill draggable={false} className="object-cover" sizes="54px" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center"><BookOpen className="h-5 w-5 text-slate-300" /></span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
        <h3 className="line-clamp-2 pr-6 text-sm font-bold leading-snug text-slate-900">{book.title}</h3>
        {children}
      </div>
    </div>
  );
}

interface EditableItemCardProps {
  item: RoadmapItem;
  stages: RoadmapStage[];
  /** 다른 단계에서 끌어온 카드가 이 카드의 앞이나 뒤에 놓일 때 표시선을 그린다 */
  dropSide: 'before' | 'after' | null;
  dropColor: string;
  onMove: (stageId: string | null) => void;
  onEditReason: () => void;
}

/** 카드 아무 곳이나 잡고 끌어 옮긴다. 키보드로는 손잡이에 초점을 두고 스페이스 키로 옮긴다. */
export function EditableItemCard({ item, stages, dropSide, dropColor, onMove, onEditReason }: EditableItemCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const removeItem = useRemoveRoadmapItem();
  const { book } = item;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      data-item={book.title}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'relative cursor-grab touch-manipulation rounded-lg border border-slate-200 bg-white shadow-sm hover:border-slate-400',
        isDragging && 'opacity-40'
      )}
    >
      {dropSide && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute z-10 rounded-full max-lg:inset-x-0 max-lg:h-1 lg:inset-y-0 lg:w-1',
            dropSide === 'before' ? 'max-lg:-top-1.5 lg:-left-1.5' : 'max-lg:-bottom-1.5 lg:-right-1.5'
          )}
          style={{ backgroundColor: dropColor }}
        />
      )}
      <ItemCardBody
        item={item}
        handle={
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            aria-label={`${book.title} 옮기기`}
            className="flex shrink-0 cursor-grab items-center self-stretch rounded text-slate-400 hover:text-slate-600"
          >
            <GripVertical className="h-5 w-5" />
          </button>
        }
      >
        <button
          type="button"
          onClick={onEditReason}
          aria-label={`${book.title} 선정 이유 ${item.reason ? '수정' : '쓰기'}`}
          className={cn('truncate text-left text-xs hover:underline', item.reason ? 'text-slate-600' : 'text-blue-600')}
        >
          {item.reason || '+ 선정 이유 쓰기'}
        </button>
        <div className="flex flex-wrap gap-1" role="group" aria-label={`${book.title} 단계 선택`}>
          {stages.map((stage, i) => {
            const isCurrent = stage.id === item.stageId;
            return (
              <button
                key={stage.id}
                type="button"
                aria-pressed={isCurrent}
                aria-label={`${i + 1}단계`}
                title={`${i + 1}단계 ${stage.title}`}
                onClick={() => !isCurrent && onMove(stage.id)}
                className={cn(
                  'h-6 w-6 rounded-full border text-xs font-semibold',
                  isCurrent ? 'text-white' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-500'
                )}
                style={isCurrent ? { backgroundColor: stageColor(i), borderColor: stageColor(i) } : undefined}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </ItemCardBody>
      <button
        type="button"
        onClick={() => confirm(`'${book.title}'을(를) 이 목록에서 뺄까요? 서재에서는 삭제되지 않습니다.`) && removeItem.mutate(item.id)}
        aria-label={`${book.title} 목록에서 빼기`}
        title="목록에서 빼기"
        className="absolute right-1.5 top-1.5 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
