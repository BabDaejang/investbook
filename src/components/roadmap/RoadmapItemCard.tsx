'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { BookOpen, GripVertical, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { UserLink } from '@/components/user/UserLink';
import { useMe } from '@/hooks/useMe';
import { useRemoveRoadmapItem, useUpdateReason, type RoadmapItem, type RoadmapStage } from '@/hooks/useRoadmaps';
import { getHighResThumbnail } from '@/lib/bookImage';
import { parseAuthors } from '@/lib/librarySearch';
import { REASON_MAX, stageColor } from '@/lib/roadmap';
import { cn } from '@/lib/utils';

function Cover({ book, className }: { book: RoadmapItem['book']; className?: string }) {
  return (
    <Link
      href={`/books/${book.id}`}
      className={cn('relative block shrink-0 aspect-[3/4] overflow-hidden rounded-md border bg-slate-100 shadow-sm', className)}
      aria-label={`${book.title} 상세 보기`}
    >
      {book.thumbnail ? (
        <Image src={getHighResThumbnail(book.thumbnail)} alt="" fill className="object-cover" sizes="112px" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center"><BookOpen className="h-6 w-6 text-slate-300" /></span>
      )}
    </Link>
  );
}

function ReasonForm({ item, onDone }: { item: RoadmapItem; onDone?: () => void }) {
  const [reason, setReason] = useState(item.reason);
  const updateReason = useUpdateReason();
  const isDirty = reason.trim() !== item.reason;

  return (
    <div className="space-y-1.5">
      <Textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="이 도서를 이 단계에 고른 이유를 적어 주세요."
        aria-label={`${item.book.title} 선정 이유`}
        maxLength={REASON_MAX}
        className="h-24 resize-none bg-white text-xs leading-relaxed"
      />
      {(isDirty || onDone) && (
        <div className="flex justify-end gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => { setReason(item.reason); onDone?.(); }}
          >
            취소
          </Button>
          <Button
            size="sm"
            className="h-7 text-xs"
            disabled={!isDirty || updateReason.isPending}
            onClick={() => updateReason.mutate({ id: item.id, reason }, { onSuccess: onDone })}
          >
            저장
          </Button>
        </div>
      )}
    </div>
  );
}

/** 보기용 카드: 표지 옆에 선정 이유를 보여주고, 길면 카드 안에서 스크롤한다. */
export function RoadmapItemCard({ item, color }: { item: RoadmapItem; color: string }) {
  const { book } = item;
  const { canManage } = useMe();
  const [isEditing, setIsEditing] = useState(false);
  const removeItem = useRemoveRoadmapItem();

  return (
    <article className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <Cover book={book} className="w-20 sm:w-28 self-start" />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="font-bold leading-snug text-slate-900 line-clamp-2">
          <Link href={`/books/${book.id}`} className="hover:text-blue-600 hover:underline">{book.title}</Link>
        </h3>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {[parseAuthors(book.authors).join(', '), book.publisher].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-3 flex-1 border-l-2 pl-3" style={{ borderColor: color }}>
          {isEditing ? (
            <ReasonForm item={item} onDone={() => setIsEditing(false)} />
          ) : item.reason ? (
            <>
              <p className="mb-1 text-[11px] font-semibold" style={{ color }}>선정 이유</p>
              <div tabIndex={0} role="region" aria-label={`${book.title} 선정 이유`} className="max-h-36 overflow-y-auto scroll-hint whitespace-pre-line pr-2 text-sm leading-relaxed text-slate-700">
                {item.reason}
              </div>
            </>
          ) : book.curationNotes.length > 0 ? (
            // 선정 이유를 아직 쓰지 않았으면 도서에 달린 큐레이션 메모로 대신한다
            <>
              <p className="mb-1 text-[11px] font-semibold" style={{ color }}>큐레이션 메모</p>
              <div tabIndex={0} role="region" aria-label={`${book.title} 큐레이션 메모`} className="max-h-36 space-y-2 overflow-y-auto scroll-hint pr-2 text-sm leading-relaxed text-slate-700">
                {book.curationNotes.map((n) => (
                  <p key={n.id} className="whitespace-pre-line">
                    {n.note} <span className="text-xs text-slate-400">— {n.author?.nickname || n.curator}</span>
                  </p>
                ))}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400">선정 이유가 아직 없습니다.</p>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="truncate">{item.addedBy && <>추천 <UserLink user={item.addedBy} /></>}</span>
          {canManage(item.addedById) && !isEditing && (
            <span className="flex shrink-0 gap-2">
              <button type="button" onClick={() => setIsEditing(true)} className="hover:text-slate-700 hover:underline">
                {item.reason ? '이유 수정' : '이유 쓰기'}
              </button>
              {item.stageId === null && (
                <button
                  type="button"
                  onClick={() => confirm(`'${book.title}'을(를) 이 목록에서 뺄까요?`) && removeItem.mutate(item.id)}
                  className="hover:text-red-600 hover:underline"
                >
                  빼기
                </button>
              )}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

/** 편집용 카드: 손잡이로 끌거나 단계 번호를 눌러 옮긴다. */
export function EditableItemCard({
  item, stages, onMove,
}: { item: RoadmapItem; stages: RoadmapStage[]; onMove: (stageId: string | null) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const removeItem = useRemoveRoadmapItem();
  const { book } = item;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn('flex gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm', isDragging && 'relative z-20 shadow-lg ring-2 ring-slate-400')}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`${book.title} 끌어서 옮기기`}
        className="flex w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        <GripVertical className="h-5 w-5" />
      </button>
      <Cover book={book} className="w-14 self-start" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-bold leading-snug text-slate-900 line-clamp-2">{book.title}</h3>
          <button
            type="button"
            onClick={() => confirm(`'${book.title}'을(를) 이 목록에서 뺄까요? 서재에서는 삭제되지 않습니다.`) && removeItem.mutate(item.id)}
            aria-label={`${book.title} 목록에서 빼기`}
            title="목록에서 빼기"
            className="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`${book.title} 단계 선택`}>
          {stages.map((stage, i) => {
            const isCurrent = stage.id === item.stageId;
            return (
              <button
                key={stage.id}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => !isCurrent && onMove(stage.id)}
                title={stage.title}
                className={cn(
                  'h-7 rounded-full border px-2.5 text-xs font-semibold transition-colors',
                  isCurrent ? 'text-white' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-400'
                )}
                style={isCurrent ? { backgroundColor: stageColor(i), borderColor: stageColor(i) } : undefined}
              >
                {i + 1}단계
              </button>
            );
          })}
        </div>
        <ReasonForm item={item} />
      </div>
    </div>
  );
}
