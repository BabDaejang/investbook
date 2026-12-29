'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AddBookDialog } from '@/components/roadmap/AddBookDialog';
import { EditableItemCard } from '@/components/roadmap/RoadmapItemCard';
import { StageBadge } from '@/components/roadmap/StageBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  useAddStage, useDeleteRoadmap, useDeleteStage, useMoveRoadmapItem, useUpdateRoadmap, useUpdateStage,
  type RoadmapDetail, type RoadmapItem, type RoadmapStage,
} from '@/hooks/useRoadmaps';
import { DESCRIPTION_MAX, MAX_STAGES, TITLE_MAX, stageColor } from '@/lib/roadmap';
import { cn } from '@/lib/utils';

const UNASSIGNED = 'unassigned';
const columnId = (stageId: string | null) => `column:${stageId ?? UNASSIGNED}`;
const stageIdOf = (column: string) => {
  const id = column.slice('column:'.length);
  return id === UNASSIGNED ? null : id;
};

/** 제목과 설명을 함께 고치는 입력 줄. 바뀐 내용이 있을 때만 저장 버튼이 나온다. */
function TitleFields({
  title, description, label, onSave,
}: { title: string; description: string | null; label: string; onSave: (v: { title: string; description: string }) => void }) {
  const [t, setT] = useState(title);
  const [d, setD] = useState(description || '');
  const isDirty = t.trim() !== title || d.trim() !== (description || '');

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSave({ title: t, description: d }); }}
      className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row"
    >
      <Input value={t} onChange={(e) => setT(e.target.value)} maxLength={TITLE_MAX} aria-label={`${label} 이름`} placeholder="이름" className="h-8 bg-white font-semibold sm:w-40" />
      <Input value={d} onChange={(e) => setD(e.target.value)} maxLength={DESCRIPTION_MAX} aria-label={`${label} 설명`} placeholder="설명 (선택)" className="h-8 flex-1 bg-white" />
      {isDirty && <Button type="submit" size="sm" disabled={!t.trim()} className="h-8">저장</Button>}
    </form>
  );
}

function Column({
  stageId, items, stages, onMove, emptyText,
}: {
  stageId: string | null;
  items: RoadmapItem[];
  stages: RoadmapStage[];
  onMove: (itemId: string, stageId: string | null) => void;
  emptyText: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(stageId) });
  return (
    <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
      <div ref={setNodeRef} className={cn('min-h-16 space-y-2 rounded-lg p-1 transition-colors', isOver && 'bg-slate-200/70')}>
        {items.map((item) => (
          <EditableItemCard key={item.id} item={item} stages={stages} onMove={(to) => onMove(item.id, to)} />
        ))}
        {items.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 py-5 text-center text-xs text-slate-400">{emptyText}</p>
        )}
      </div>
    </SortableContext>
  );
}

export function RoadmapEditor({ roadmap }: { roadmap: RoadmapDetail }) {
  const router = useRouter();
  const { stages, items } = roadmap;
  const moveItem = useMoveRoadmapItem(roadmap.id);
  const updateRoadmap = useUpdateRoadmap();
  const deleteRoadmap = useDeleteRoadmap();
  const addStage = useAddStage();
  const updateStage = useUpdateStage();
  const deleteStage = useDeleteStage();
  const [addTarget, setAddTarget] = useState<{ stageId: string; label: string } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const itemsIn = (stageId: string | null) => items.filter((i) => i.stageId === stageId);
  const waiting = itemsIn(null);
  const onSaved = { onSuccess: () => { toast.success('저장되었습니다.'); } };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (overId.startsWith('column:')) {
      moveItem(activeId, stageIdOf(overId));
      return;
    }

    const overItem = items.find((i) => i.id === overId);
    const activeItem = items.find((i) => i.id === activeId);
    if (!overItem || !activeItem) return;
    const column = itemsIn(overItem.stageId);
    const overIndex = column.findIndex((i) => i.id === overId);
    if (activeItem.stageId === overItem.stageId) {
      moveItem(activeId, overItem.stageId, overIndex);
      return;
    }
    // 다른 단계로 옮길 때는 놓은 위치가 대상 카드의 아래쪽 절반이면 그 뒤에 넣는다
    const top = active.rect.current.translated?.top ?? 0;
    const isBelow = top > over.rect.top + over.rect.height / 2;
    moveItem(activeId, overItem.stageId, overIndex + (isBelow ? 1 : 0));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-4">
        <TitleFields
          title={roadmap.title}
          description={roadmap.description}
          label="큐레이팅"
          onSave={(v) => updateRoadmap.mutate({ id: roadmap.id, ...v }, onSaved)}
        />
        <Button
          variant="outline"
          size="sm"
          className="h-8 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          disabled={deleteRoadmap.isPending}
          onClick={() => {
            if (!confirm(`'${roadmap.title}' 큐레이팅을 삭제할까요? 단계와 선정 이유가 함께 삭제되며 되돌릴 수 없습니다. 도서는 서재에 남습니다.`)) return;
            deleteRoadmap.mutate(roadmap.id, { onSuccess: () => router.push('/roadmaps') });
          }}
        >
          <Trash2 className="mr-1 h-3.5 w-3.5" /> 큐레이팅 삭제
        </Button>
      </div>

      <DndContext id={`roadmap-${roadmap.id}`} sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
        {waiting.length > 0 && (
          <section className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-3" aria-label="단계 배정 대기">
            <div className="mb-2 flex items-center gap-2 px-1">
              <StageBadge index={-1} />
              <p className="text-xs text-slate-500">단계 번호를 누르거나 끌어서 배정하세요. ({waiting.length}권)</p>
            </div>
            <Column stageId={null} items={waiting} stages={stages} onMove={moveItem} emptyText="" />
          </section>
        )}

        {stages.map((stage, i) => {
          const stageItems = itemsIn(stage.id);
          const label = `${i + 1}단계`;
          return (
            <section
              key={stage.id}
              aria-label={`${label} ${stage.title}`}
              className="rounded-xl border border-l-4 bg-slate-50 p-3"
              style={{ borderLeftColor: stageColor(i) }}
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 px-1">
                <StageBadge index={i} className="text-xs" />
                <TitleFields
                  title={stage.title}
                  description={stage.description}
                  label={label}
                  onSave={(v) => updateStage.mutate({ id: stage.id, ...v }, onSaved)}
                />
                <Button size="sm" variant="outline" className="h-8 bg-white" onClick={() => setAddTarget({ stageId: stage.id, label })}>
                  <Plus className="mr-1 h-3.5 w-3.5" /> 도서 추가
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`${label} 삭제`}
                  title="단계 삭제"
                  className="h-8 w-8 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  onClick={() => {
                    const detail = stageItems.length ? ` 담긴 도서 ${stageItems.length}권은 배정 대기로 돌아갑니다.` : '';
                    if (confirm(`${label} '${stage.title}'을(를) 삭제할까요?${detail}`)) deleteStage.mutate(stage.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <Column stageId={stage.id} items={stageItems} stages={stages} onMove={moveItem} emptyText="도서를 끌어다 놓거나 [도서 추가]를 누르세요." />
            </section>
          );
        })}
      </DndContext>

      {stages.length < MAX_STAGES && (
        <Button variant="outline" className="w-full border-dashed" disabled={addStage.isPending} onClick={() => addStage.mutate(roadmap.id)}>
          <Plus className="mr-1 h-4 w-4" /> {stages.length + 1}단계 추가
        </Button>
      )}

      {addTarget && (
        <AddBookDialog roadmap={roadmap} stageId={addTarget.stageId} stageLabel={addTarget.label} onClose={() => setAddTarget(null)} />
      )}
    </div>
  );
}
