'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCorners, pointerWithin, useDroppable,
  useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragMoveEvent,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AddBookDialog } from '@/components/roadmap/AddBookDialog';
import { EditableItemCard, ItemCardBody } from '@/components/roadmap/EditableItemCard';
import { ReasonForm } from '@/components/roadmap/RoadmapItemCard';
import { StageBadge } from '@/components/roadmap/StageBadge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useBooks } from '@/hooks/useBooks';
import {
  useAddStage, useDeleteRoadmap, useDeleteStage, useMoveRoadmapItem, useUpdateRoadmap, useUpdateStage,
  type RoadmapDetail, type RoadmapItem, type RoadmapStage,
} from '@/hooks/useRoadmaps';
import { DESCRIPTION_MAX, MAX_STAGES, TITLE_MAX, stageColor } from '@/lib/roadmap';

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

interface DropHint {
  overId: string;
  isAfter: boolean;
}

function Column({
  stageId, items, stages, color, isTarget, hint, onMove, onEditReason, emptyText,
}: {
  stageId: string | null;
  items: RoadmapItem[];
  stages: RoadmapStage[];
  color: string;
  isTarget: boolean;
  hint: DropHint | null;
  onMove: (itemId: string, stageId: string | null) => void;
  onEditReason: (item: RoadmapItem) => void;
  emptyText: string;
}) {
  const { setNodeRef } = useDroppable({ id: columnId(stageId) });
  return (
    <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
      <div
        ref={setNodeRef}
        className="grid min-h-20 grid-cols-1 gap-2 rounded-lg p-1.5 outline-2 -outline-offset-2 outline-dashed transition-colors lg:grid-cols-2 2xl:grid-cols-3"
        style={{ outlineColor: isTarget ? color : 'transparent', backgroundColor: isTarget ? `${color}14` : undefined }}
      >
        {items.map((item) => (
          <EditableItemCard
            key={item.id}
            item={item}
            stages={stages}
            dropSide={hint?.overId === item.id ? (hint.isAfter ? 'after' : 'before') : null}
            dropColor={color}
            onMove={(to) => onMove(item.id, to)}
            onEditReason={() => onEditReason(item)}
          />
        ))}
        {items.length === 0 && (
          <p className="col-span-full flex items-center justify-center rounded-lg border border-dashed border-slate-300 px-3 text-center text-xs text-slate-400">{emptyText}</p>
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

  const [editingItem, setEditingItem] = useState<RoadmapItem | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [targetColumn, setTargetColumn] = useState<string | null>(null);
  const [hint, setHint] = useState<DropHint | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  // [도서 추가]를 눌렀을 때 바로 보이도록 서재 목록을 미리 받아 둔다
  useBooks({ sort: 'title_asc' });

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // 터치는 길게 눌러야 끌리게 하여 화면 스크롤과 구분한다
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  // 마우스·터치는 포인터 아래의 카드(없으면 단계)를, 키보드는 가장 가까운 대상을 고른다
  const detectCollision: CollisionDetection = (args) => {
    pointer.current = args.pointerCoordinates;
    if (!args.pointerCoordinates) return closestCorners(args);
    const hits = pointerWithin(args);
    const cards = hits.filter((hit) => !String(hit.id).startsWith('column:'));
    if (hits.length > 0) return cards.length > 0 ? cards : hits;

    // 단계 제목이나 단계 사이에 놓아도 가장 가까운 단계로 들어가게 한다
    const { y } = args.pointerCoordinates;
    const columns = [...args.droppableRects].filter(([id]) => String(id).startsWith('column:'));
    const distance = (rect: { top: number; bottom: number }) => Math.max(rect.top - y, y - rect.bottom, 0);
    const nearest = columns.sort(([, a], [, b]) => distance(a) - distance(b))[0];
    return nearest ? [{ id: nearest[0] }] : [];
  };
  const itemsIn = (stageId: string | null) => items.filter((i) => i.stageId === stageId);
  const waiting = itemsIn(null);
  const onSaved = { onSuccess: () => { toast.success('저장되었습니다.'); } };

  const activeItem = items.find((i) => i.id === activeId);

  /** 지금 놓으면 들어갈 단계와, 다른 단계의 카드 위라면 그 앞뒤 중 어디인지 계산한다. */
  const getDrop = ({ active, over }: DragMoveEvent | DragEndEvent) => {
    const moving = items.find((i) => i.id === active.id);
    if (!over || !moving) return null;
    const overId = String(over.id);
    if (overId.startsWith('column:')) return { column: overId, stageId: stageIdOf(overId), moving, overItem: null, hint: null };

    const overItem = items.find((i) => i.id === overId);
    if (!overItem) return null;
    const base = { column: columnId(overItem.stageId), stageId: overItem.stageId, moving };
    if (overItem.stageId === moving.stageId) return { ...base, overItem, hint: null };

    const rect = active.rect.current.translated;
    const point = pointer.current ?? {
      x: (rect?.left ?? 0) + (rect?.width ?? 0) / 2,
      y: (rect?.top ?? 0) + (rect?.height ?? 0) / 2,
    };
    // 카드가 한 줄에 하나면 위아래, 여러 개면 좌우로 앞뒤를 나눈다
    const isSingleColumn = window.matchMedia('(max-width: 1023px)').matches;
    const isAfter = isSingleColumn
      ? point.y > over.rect.top + over.rect.height / 2
      : point.x > over.rect.left + over.rect.width / 2;
    return { ...base, overItem, hint: { overId, isAfter } };
  };

  const handleDragMove = (event: DragMoveEvent) => {
    const drop = getDrop(event);
    setTargetColumn(drop?.column ?? null);
    setHint((prev) =>
      prev?.overId === drop?.hint?.overId && prev?.isAfter === drop?.hint?.isAfter ? prev : drop?.hint ?? null
    );
  };

  const resetDrag = () => {
    setActiveId(null);
    setTargetColumn(null);
    setHint(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const drop = getDrop(event);
    resetDrag();
    if (!drop) return;
    const { moving, stageId, overItem } = drop;
    if (!overItem) {
      if (stageId !== moving.stageId) moveItem(moving.id, stageId);
      return;
    }
    if (overItem.id === moving.id) return;
    const overIndex = itemsIn(stageId).findIndex((i) => i.id === overItem.id);
    moveItem(moving.id, stageId, overIndex + (drop.hint?.isAfter ? 1 : 0));
  };

  const columnProps = (stageId: string | null, color: string) => ({
    stageId,
    items: itemsIn(stageId),
    stages,
    color,
    isTarget: targetColumn === columnId(stageId),
    hint,
    onMove: moveItem,
    onEditReason: setEditingItem,
  });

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

      <p className="text-sm text-slate-600">카드를 잡고 원하는 단계로 끌어 옮기세요. 변경 내용은 바로 저장됩니다.</p>

      <DndContext
        id={`roadmap-${roadmap.id}`}
        sensors={sensors}
        collisionDetection={detectCollision}
        autoScroll={{ threshold: { x: 0, y: 0.1 } }}
        onDragStart={({ active }) => setActiveId(String(active.id))}
        onDragMove={handleDragMove}
        onDragEnd={handleDragEnd}
        onDragCancel={resetDrag}
      >
        {waiting.length > 0 && (
          <section className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-3" aria-label="단계 배정 대기">
            <div className="mb-2 flex items-center gap-2 px-1">
              <StageBadge index={-1} />
              <p className="text-xs text-slate-500">카드를 끌어서 옮기거나 단계 번호를 눌러 배정하세요. ({waiting.length}권)</p>
            </div>
            <Column {...columnProps(null, '#64748B')} emptyText="" />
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
              <Column {...columnProps(stage.id, stageColor(i))} emptyText="도서를 끌어다 놓거나 [도서 추가]를 누르세요." />
            </section>
          );
        })}

        <DragOverlay dropAnimation={null}>
          {activeItem && (
            <div className="cursor-grabbing rounded-lg border border-slate-300 bg-white shadow-xl">
              <ItemCardBody item={activeItem} />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {stages.length < MAX_STAGES && (
        <Button variant="outline" className="w-full border-dashed" disabled={addStage.isPending} onClick={() => addStage.mutate(roadmap.id)}>
          <Plus className="mr-1 h-4 w-4" /> {stages.length + 1}단계 추가
        </Button>
      )}

      <Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
        <DialogContent className="p-5 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="pr-6 text-base font-bold">{editingItem?.book.title}</DialogTitle>
            <DialogDescription className="text-xs">이 도서를 고른 이유를 적습니다. 방문자에게 표지와 함께 표시됩니다.</DialogDescription>
          </DialogHeader>
          {editingItem && <ReasonForm key={editingItem.id} item={editingItem} onDone={() => setEditingItem(null)} />}
        </DialogContent>
      </Dialog>

      {addTarget && (
        <AddBookDialog roadmap={roadmap} stageId={addTarget.stageId} stageLabel={addTarget.label} onClose={() => setAddTarget(null)} />
      )}
    </div>
  );
}
