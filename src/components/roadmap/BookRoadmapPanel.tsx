'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { StageBadge } from '@/components/roadmap/StageBadge';
import { Button } from '@/components/ui/button';
import { useMe } from '@/hooks/useMe';
import { useAddRoadmapItem, useRemoveRoadmapItem, useRestoreRoadmapItem, useRoadmaps, type RoadmapSummary } from '@/hooks/useRoadmaps';
import { stageColor } from '@/lib/roadmap';
import { cn } from '@/lib/utils';

function AddForm({ roadmap, bookId, onClose }: { roadmap: RoadmapSummary; bookId: string; onClose: () => void }) {
  const { isAdmin } = useMe();
  const addItem = useAddRoadmapItem();
  const [stageId, setStageId] = useState<string | null>(null);

  return (
    <div className="space-y-2 rounded-lg border bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-700">{roadmap.title}</p>
      {isAdmin ? (
        <div className="flex flex-wrap gap-1" role="group" aria-label="단계 선택">
          {roadmap.stages.map((stage, i) => {
            const isSelected = stage.id === stageId;
            return (
              <button
                key={stage.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setStageId(isSelected ? null : stage.id)}
                className={cn('rounded-full border px-2 py-0.5 text-[11px] font-semibold', isSelected ? 'text-white' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-400')}
                style={isSelected ? { backgroundColor: stageColor(i), borderColor: stageColor(i) } : undefined}
              >
                {i + 1}단계 {stage.title}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">담으면 관리자가 단계를 정합니다.</p>
      )}
      <div className="flex justify-end gap-1.5">
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={onClose}>취소</Button>
        <Button
          size="sm"
          className="h-7 text-xs"
          disabled={addItem.isPending}
          onClick={() =>
            addItem.mutate(
              { roadmapId: roadmap.id, bookId, stageId },
              { onSuccess: () => { toast.success(`'${roadmap.title}'에 담았습니다.`); onClose(); } }
            )
          }
        >
          담기
        </Button>
      </div>
    </div>
  );
}

/** 이미 담긴 큐레이팅. 담은 사람과 관리자는 (−)를 눌러 바로 뺄 수 있다. */
function JoinedRow({ roadmap, item }: { roadmap: RoadmapSummary; item: RoadmapSummary['items'][number] }) {
  const { isAdmin, canManage } = useMe();
  const removeItem = useRemoveRoadmapItem();
  const restoreItem = useRestoreRoadmapItem();
  const label = (
    <>
      <StageBadge index={roadmap.stages.findIndex((s) => s.id === item.stageId)} />
      <span className="truncate">{roadmap.title}</span>
    </>
  );

  const remove = () => {
    if (!isAdmin && item.stageId && !confirm(`'${roadmap.title}'에서 뺄까요? 다시 담으면 관리자가 단계를 새로 정해야 합니다.`)) return;
    const index = roadmap.items.filter((i) => i.stageId === item.stageId).findIndex((i) => i.id === item.id);
    removeItem.mutate(item.id, {
      onSuccess: () => toast.success(`'${roadmap.title}'에서 뺐습니다.`, {
        duration: 8000,
        action: {
          label: '되돌리기',
          onClick: () => restoreItem.mutate({
            roadmapId: roadmap.id,
            bookId: item.bookId,
            stageId: item.stageId,
            index: isAdmin ? index : undefined,
          }),
        },
      }),
    });
  };

  return (
    <div className="flex items-stretch overflow-hidden rounded-lg border text-xs font-medium text-slate-700">
      {canManage(item.addedById) ? (
        <button
          type="button"
          onClick={remove}
          disabled={removeItem.isPending}
          aria-label={`${roadmap.title}에서 빼기`}
          title="눌러서 빼기"
          className="group flex min-w-0 flex-1 items-center gap-2 px-2.5 py-1.5 text-left hover:bg-red-50 disabled:opacity-50"
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-red-200 text-red-600 group-hover:border-red-600 group-hover:bg-red-600 group-hover:text-white">
            <Minus className="h-3 w-3" />
          </span>
          {label}
        </button>
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-1.5">{label}</span>
      )}
      <Link
        href={`/roadmaps/${roadmap.id}`}
        aria-label={`${roadmap.title} 큐레이팅 보기`}
        title="큐레이팅 보기"
        className="flex shrink-0 items-center border-l px-2 text-slate-400 hover:bg-slate-50 hover:text-slate-700"
      >
        <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

/** 도서 상세 화면: 이 도서가 담긴 큐레이팅과 단계를 보여주고, 다른 큐레이팅에 담는다. */
export function BookRoadmapPanel({ bookId }: { bookId: string }) {
  const { user } = useMe();
  const { data: roadmaps } = useRoadmaps();
  const [addingId, setAddingId] = useState<string | null>(null);
  if (!roadmaps?.length) return null;

  const rows = roadmaps.map((roadmap) => ({ roadmap, item: roadmap.items.find((i) => i.bookId === bookId) }));
  const joined = rows.filter((r) => r.item);
  const available = rows.filter((r) => !r.item);
  const adding = available.find((r) => r.roadmap.id === addingId)?.roadmap;
  if (!user && joined.length === 0) return null;

  return (
    <div className="space-y-2">
      <span className="block text-xs font-semibold text-slate-500">수준별 큐레이팅</span>
      {joined.map(({ roadmap, item }) => <JoinedRow key={roadmap.id} roadmap={roadmap} item={item!} />)}
      {user && (
        adding ? (
          <AddForm key={adding.id} roadmap={adding} bookId={bookId} onClose={() => setAddingId(null)} />
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {available.map(({ roadmap }) => (
              <button
                key={roadmap.id}
                type="button"
                onClick={() => setAddingId(roadmap.id)}
                className="flex items-center gap-1 rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-slate-500"
              >
                <Plus className="h-3 w-3" /> {roadmap.title}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}

/** 신규 등록 화면: 등록과 함께 담을 큐레이팅을 고른다. */
export function RoadmapPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const { data: roadmaps } = useRoadmaps();
  if (!roadmaps?.length) return null;
  return (
    <div className="space-y-2 border-t pt-5">
      <span className="block text-xs font-semibold text-slate-500">수준별 큐레이팅 <span className="font-normal text-slate-400">(선택)</span></span>
      <div className="flex flex-wrap gap-1.5">
        {roadmaps.map(({ id, title }) => {
          const isSelected = value.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(isSelected ? value.filter((v) => v !== id) : [...value, id])}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[11px] font-medium',
                isSelected ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
              )}
            >
              {title}
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-slate-400">고르면 단계 배정 대기로 담기고, 큐레이션 메모가 함께 표시됩니다.</p>
    </div>
  );
}
