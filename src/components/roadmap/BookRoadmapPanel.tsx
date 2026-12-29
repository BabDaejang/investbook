'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { StageBadge } from '@/components/roadmap/StageBadge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/hooks/useMe';
import { useAddRoadmapItem, useRoadmaps, type RoadmapSummary } from '@/hooks/useRoadmaps';
import { REASON_MAX, stageColor } from '@/lib/roadmap';
import { cn } from '@/lib/utils';

function AddForm({ roadmap, bookId, onClose }: { roadmap: RoadmapSummary; bookId: string; onClose: () => void }) {
  const { isAdmin } = useMe();
  const addItem = useAddRoadmapItem();
  const [stageId, setStageId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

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
      <Textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="이 도서를 고른 이유 (선택)"
        aria-label="선정 이유"
        maxLength={REASON_MAX}
        className="h-20 resize-none bg-white text-xs"
      />
      <div className="flex justify-end gap-1.5">
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={onClose}>취소</Button>
        <Button
          size="sm"
          className="h-7 text-xs"
          disabled={addItem.isPending}
          onClick={() =>
            addItem.mutate(
              { roadmapId: roadmap.id, bookId, stageId, reason },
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
      {joined.map(({ roadmap, item }) => (
        <Link key={roadmap.id} href={`/roadmaps/${roadmap.id}`} className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
          <StageBadge index={roadmap.stages.findIndex((s) => s.id === item!.stageId)} />
          <span className="truncate">{roadmap.title}</span>
        </Link>
      ))}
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
