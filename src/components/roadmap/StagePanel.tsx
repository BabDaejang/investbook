'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import { CurationNotes } from '@/components/book/CurationNotes';
import { EditableItemCard } from '@/components/roadmap/EditableItemCard';
import { RoadmapShareButtons } from '@/components/roadmap/RoadmapShareButtons';
import { StageBadge } from '@/components/roadmap/StageBadge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  useAddStage, useDeleteRoadmap, useDeleteStage, useUpdateRoadmap, useUpdateStage,
  type RoadmapDetail, type RoadmapItem,
} from '@/hooks/useRoadmaps';
import { DESCRIPTION_MAX, MAX_STAGES, TITLE_MAX, stageColor } from '@/lib/roadmap';
import { cn } from '@/lib/utils';

const UNASSIGNED = 'unassigned';
const COLUMN_PREFIX = 'column:';
export const isColumnId = (id: string | number) => String(id).startsWith(COLUMN_PREFIX);
export const columnId = (stageId: string | null) => COLUMN_PREFIX + (stageId ?? UNASSIGNED);
export const stageIdOf = (column: string) => {
  const id = column.slice(COLUMN_PREFIX.length);
  return id === UNASSIGNED ? null : id;
};

export interface DropHint {
  overId: string;
  isAfter: boolean;
}

/** 이름과 설명을 고치고 삭제하는 양식 */
function EditForm({
  title, description, label, onSave, onDelete, onClose,
}: {
  title: string;
  description: string | null;
  label: string;
  onSave: (v: { title: string; description: string }) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [t, setT] = useState(title);
  const [d, setD] = useState(description || '');
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); onSave({ title: t, description: d }); onClose(); }}
      className="space-y-2 rounded-lg border bg-white p-2"
    >
      <Input value={t} onChange={(e) => setT(e.target.value)} maxLength={TITLE_MAX} aria-label={`${label} 이름`} placeholder="이름" className="h-8" autoFocus />
      <Input value={d} onChange={(e) => setD(e.target.value)} maxLength={DESCRIPTION_MAX} aria-label={`${label} 설명`} placeholder="설명 (선택)" className="h-8" />
      <div className="flex gap-1.5">
        <Button type="button" size="sm" variant="ghost" onClick={onDelete} className="mr-auto h-7 text-xs text-red-600 hover:bg-red-50 hover:text-red-700">
          <Trash2 className="mr-1 h-3.5 w-3.5" /> {label} 삭제
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onClose} className="h-7 text-xs">취소</Button>
        <Button type="submit" size="sm" disabled={!t.trim()} className="h-7 text-xs">저장</Button>
      </div>
    </form>
  );
}

interface StageSectionProps {
  stageId: string | null;
  index: number;
  title: string;
  description: string | null;
  items: RoadmapItem[];
  isActive: boolean;
  isTarget: boolean;
  hint: DropHint | null;
  onActivate: () => void;
  onOpenNotes: (item: RoadmapItem) => void;
}

function StageSection({
  stageId, index, title, description, items, isActive, isTarget, hint, onActivate, onOpenNotes,
}: StageSectionProps) {
  const { setNodeRef } = useDroppable({ id: columnId(stageId) });
  const updateStage = useUpdateStage();
  const deleteStage = useDeleteStage();
  const [isEditing, setIsEditing] = useState(false);
  const color = index < 0 ? '#64748B' : stageColor(index);
  const label = index < 0 ? '배정 대기' : `${index + 1}단계`;

  return (
    <section
      ref={setNodeRef}
      aria-label={`${label} ${title}`}
      className="flex flex-col gap-1.5 rounded-xl border-2 p-2 transition-colors max-xl:w-64 max-xl:shrink-0"
      style={{
        borderColor: isActive || isTarget ? color : '#E2E8F0',
        borderStyle: isTarget ? 'dashed' : 'solid',
        backgroundColor: isTarget ? `${color}1F` : isActive ? `${color}0D` : '#F8FAFC',
      }}
    >
      {isEditing && stageId ? (
        <EditForm
          title={title}
          description={description}
          label={label}
          onSave={(v) => updateStage.mutate({ id: stageId, ...v })}
          onClose={() => setIsEditing(false)}
          onDelete={() => {
            const detail = items.length ? ` 담긴 도서 ${items.length}권은 배정 대기로 돌아갑니다.` : '';
            if (confirm(`${label} '${title}'을(를) 삭제할까요?${detail}`)) deleteStage.mutate(stageId);
          }}
        />
      ) : (
        <div className="flex items-center gap-1.5">
          <StageBadge index={index} className="text-xs" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-bold text-slate-800">{title}</h2>
            {description && <p className="truncate text-[11px] text-slate-500">{description}</p>}
          </div>
          <span className="text-xs text-slate-400">{items.length}권</span>
          {stageId && (
            <button type="button" onClick={() => setIsEditing(true)} aria-label={`${label} 이름 수정`} title="이름·설명 수정" className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700">
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        {items.map((item) => (
          <EditableItemCard
            key={item.id}
            item={item}
            dropSide={hint?.overId === item.id ? (hint.isAfter ? 'after' : 'before') : null}
            dropColor={color}
            onOpenNotes={() => onOpenNotes(item)}
          />
        ))}
      </SortableContext>

      {stageId && (
        <button
          type="button"
          aria-pressed={isActive}
          aria-label={`${label}에 도서 추가`}
          onClick={onActivate}
          className={cn(
            'flex items-center justify-center gap-1 rounded-lg border border-dashed px-2 text-xs font-medium',
            items.length === 0 ? 'min-h-16' : 'min-h-9',
            isActive ? 'bg-white' : 'border-slate-300 text-slate-500 hover:border-slate-500 hover:text-slate-700'
          )}
          style={isActive ? { borderColor: color, color } : undefined}
        >
          {isTarget ? '여기에 놓기' : isActive ? '서재에서 도서를 누르면 여기에 담깁니다' : <><Plus className="h-3.5 w-3.5" /> 도서 추가</>}
        </button>
      )}
    </section>
  );
}

interface StagePanelProps {
  roadmap: RoadmapDetail;
  activeStageId: string | null;
  targetColumn: string | null;
  hint: DropHint | null;
  onActivate: (stageId: string) => void;
}

/** 큐레이팅 편집 패널. 넓은 화면에서는 서재 오른쪽에 세로로, 좁은 화면에서는 위쪽에 가로로 놓인다. */
export function StagePanel({ roadmap, activeStageId, targetColumn, hint, onActivate }: StagePanelProps) {
  const router = useRouter();
  const updateRoadmap = useUpdateRoadmap();
  const deleteRoadmap = useDeleteRoadmap();
  const addStage = useAddStage();
  const [isEditing, setIsEditing] = useState(false);
  const [notesItemId, setNotesItemId] = useState<string | null>(null);

  const { stages, items } = roadmap;
  const notesBook = items.find((i) => i.id === notesItemId)?.book;
  const waiting = items.filter((i) => i.stageId === null);
  const sectionProps = (stageId: string | null) => ({
    stageId,
    items: items.filter((i) => i.stageId === stageId),
    isActive: stageId !== null && stageId === activeStageId,
    isTarget: targetColumn === columnId(stageId),
    hint,
    onOpenNotes: (item: RoadmapItem) => setNotesItemId(item.id),
  });

  return (
    <>
      <div className="shrink-0 border-b p-3">
        {isEditing ? (
          <EditForm
            title={roadmap.title}
            description={roadmap.description}
            label="큐레이팅"
            onSave={(v) => updateRoadmap.mutate({ id: roadmap.id, ...v })}
            onClose={() => setIsEditing(false)}
            onDelete={() => {
              if (!confirm(`'${roadmap.title}' 큐레이팅을 삭제할까요? 단계 구성이 삭제되며 되돌릴 수 없습니다. 도서와 큐레이션 메모는 서재에 남습니다.`)) return;
              deleteRoadmap.mutate(roadmap.id, { onSuccess: () => router.push('/') });
            }}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-1">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-slate-400">수준별 큐레이팅</p>
              <h1 className="truncate text-base font-bold text-slate-900">{roadmap.title}</h1>
            </div>
            {/* 폭이 넉넉할 때만 제목과 같은 줄에 둔다 */}
            <RoadmapShareButtons roadmap={roadmap} className="order-last mt-1.5 w-full sm:max-xl:order-none sm:max-xl:mt-0 sm:max-xl:w-auto" />
            <Button size="icon" variant="ghost" aria-label="큐레이팅 이름 수정" title="이름·설명 수정" onClick={() => setIsEditing(true)} className="h-8 w-8 text-slate-500">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => router.push(`/roadmaps/${roadmap.id}?preview=1`)} title="방문자에게 보이는 화면" className="h-8 text-xs">
              <Eye className="mr-1 h-3.5 w-3.5" /> 미리보기
            </Button>
            <Button size="icon" variant="ghost" aria-label="큐레이팅 편집 닫기" title="닫기" onClick={() => router.push('/')} className="h-8 w-8 text-slate-500">
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-1 gap-2.5 overflow-auto scrollbar-thin p-3 max-xl:items-start xl:flex-col">
        {waiting.length > 0 && (
          <StageSection {...sectionProps(null)} index={-1} title="끌어서 단계 지정" description={null} onActivate={() => {}} />
        )}
        {stages.map((stage, i) => (
          <StageSection
            key={stage.id}
            {...sectionProps(stage.id)}
            index={i}
            title={stage.title}
            description={stage.description}
            onActivate={() => onActivate(stage.id)}
          />
        ))}
        {stages.length < MAX_STAGES && (
          <Button variant="ghost" size="sm" disabled={addStage.isPending} onClick={() => addStage.mutate(roadmap.id)} className="shrink-0 text-xs text-slate-500">
            <Plus className="mr-1 h-3.5 w-3.5" /> {stages.length + 1}단계 만들기
          </Button>
        )}
      </div>

      <Dialog open={!!notesBook} onOpenChange={(open) => !open && setNotesItemId(null)}>
        <DialogContent className="p-5 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="pr-6 text-base font-bold">{notesBook?.title}</DialogTitle>
            <DialogDescription className="text-xs">도서 상세 화면의 큐레이션 메모와 같은 메모입니다. 큐레이팅을 보는 사람에게도 함께 표시됩니다.</DialogDescription>
          </DialogHeader>
          {notesBook && <CurationNotes key={notesBook.id} book={notesBook} listClassName="max-h-[40dvh]" isFormOpen />}
        </DialogContent>
      </Dialog>
    </>
  );
}
