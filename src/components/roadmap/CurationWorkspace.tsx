'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCorners, pointerWithin, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragMoveEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { ArrowDown, Loader2 } from 'lucide-react';
import { LibraryToolbar } from '@/components/book/LibraryToolbar';
import { MiniCover } from '@/components/roadmap/EditableItemCard';
import { PickableBookCard } from '@/components/roadmap/PickableBookCard';
import { StagePanel, columnId, isColumnId, stageIdOf, type DropHint } from '@/components/roadmap/StagePanel';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useBooks, useBookSearch } from '@/hooks/useBooks';
import {
  findRoadmapItem, isPendingItem, stageBookKey, useAddBookToStage, useMoveRoadmapItem, type RoadmapDetail, type StageBook,
} from '@/hooks/useRoadmaps';
import { filterLibraryBooks, parseAuthors } from '@/lib/librarySearch';
import { stageColor } from '@/lib/roadmap';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/uiStore';

const SEARCH_DELAY_MS = 400;
const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3';

interface LibraryBook {
  id: string;
  isbn: string | null;
  title: string;
  authors: string;
  publisher: string | null;
  thumbnail: string | null;
}

const toStageBook = (book: LibraryBook): StageBook => ({
  id: book.id,
  isbn13: book.isbn ?? undefined,
  title: book.title,
  authors: parseAuthors(book.authors),
  publisher: book.publisher,
  thumbnail: book.thumbnail,
});

/** 관리자용 편집 화면: 연구회 서재와 단계 패널을 나란히 두고, 서재의 도서를 누르거나 끌어서 담는다. */
export function CurationWorkspace({ roadmap }: { roadmap: RoadmapDetail }) {
  const { stages, items } = roadmap;
  const { selectedCategories, searchQuery, sortBy, setCurating } = useUiStore();
  const addBook = useAddBookToStage(roadmap.id);
  const moveItem = useMoveRoadmapItem(roadmap.id);

  const [pickedStageId, setPickedStageId] = useState<string | null>(null);
  const activeIndex = Math.max(0, stages.findIndex((s) => s.id === pickedStageId));
  const activeStageId = stages[activeIndex]?.id ?? null;

  const [dragging, setDragging] = useState<{ title: string; thumbnail: string | null } | null>(null);
  const [targetColumn, setTargetColumn] = useState<string | null>(null);
  const [hint, setHint] = useState<DropHint | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const newBooksRef = useRef<HTMLElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCurating(true);
    return () => setCurating(false);
  }, [setCurating]);

  // ── 서재 도서와 새 도서 ──
  const library = useBooks({ categoryIds: selectedCategories, sort: sortBy });
  const wholeLibrary = useBooks({ categoryIds: [], sort: sortBy });
  const deferredQuery = useDeferredValue(searchQuery);
  const libraryBooks = useMemo(
    () => filterLibraryBooks<LibraryBook>(library.data ?? [], deferredQuery).map(toStageBook),
    [library.data, deferredQuery]
  );

  // 외부 도서 검색은 입력이 잠시 멈춘 뒤에 요청한다
  const [newQuery, setNewQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setNewQuery(searchQuery.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);
  const search = useBookSearch(newQuery);
  const isSearching = searchQuery.trim() !== newQuery || search.isLoading || wholeLibrary.isLoading;

  // 검색된 도서가 이미 서재에 있으면 서재 도서로 바꾸고, 위 목록에 이미 보이는 도서는 뺀다
  const otherBooks = useMemo(() => {
    const shown = new Set(libraryBooks.map((b) => b.id));
    const registered: LibraryBook[] = wholeLibrary.data ?? [];
    return ((search.data?.items ?? []) as StageBook[])
      .map((found) => {
        const match = found.isbn13 && registered.find((b) => b.isbn === found.isbn13);
        return match ? toStageBook(match) : found;
      })
      .filter((b) => !b.id || !shown.has(b.id));
  }, [libraryBooks, wholeLibrary.data, search.data]);

  /** 도서를 단계에 넣는다. 이미 담긴 도서면 그 단계로 옮긴다. */
  const putBook = (book: StageBook, stageId: string | null, index?: number) => {
    const item = findRoadmapItem(items, book);
    if (!item) {
      addBook.mutate({ book, stageId, index });
    } else if (!isPendingItem(item) && item.stageId !== stageId) {
      moveItem(item.id, stageId, index);
    }
  };

  const activateStage = (stageId: string) => {
    setPickedStageId(stageId);
    searchRef.current?.focus();
  };

  // ── 끌어 놓기 ──
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // 터치는 길게 눌러야 끌리게 하여 화면 스크롤과 구분한다
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // 포인터 아래의 카드, 없으면 단계를 고른다. 단계 사이의 틈이면 가장 가까운 단계로 본다
  const detectCollision: CollisionDetection = (args) => {
    pointer.current = args.pointerCoordinates;
    if (!args.pointerCoordinates) return closestCorners(args);
    const hits = pointerWithin(args);
    const cards = hits.filter((hit) => !isColumnId(hit.id));
    if (hits.length > 0) return cards.length > 0 ? cards : hits;

    const { x, y } = args.pointerCoordinates;
    const panel = panelRef.current?.getBoundingClientRect();
    if (!panel || x < panel.left || x > panel.right || y < panel.top || y > panel.bottom) return [];
    const distance = (r: { top: number; bottom: number; left: number; right: number }) =>
      Math.max(r.top - y, y - r.bottom, 0) + Math.max(r.left - x, x - r.right, 0);
    const nearest = [...args.droppableRects]
      .filter(([id]) => isColumnId(id))
      .sort(([, a], [, b]) => distance(a) - distance(b))[0];
    return nearest ? [{ id: nearest[0] }] : [];
  };

  /** 지금 놓으면 들어갈 단계와 순서를 계산한다. */
  const getDrop = ({ active, over }: DragMoveEvent | DragEndEvent) => {
    if (!over) return null;
    const overId = String(over.id);
    if (isColumnId(overId)) return { stageId: stageIdOf(overId), index: undefined, hint: null };

    const overItem = items.find((i) => i.id === overId);
    if (!overItem) return null;
    const { stageId } = overItem;
    const index = items.filter((i) => i.stageId === stageId).indexOf(overItem);
    const moving = items.find((i) => i.id === active.id);
    // 같은 단계 안에서는 카드들이 비켜나며 자리를 보여주므로 표시선이 필요 없다
    if (moving?.stageId === stageId) return { stageId, index, hint: null };

    const rect = active.rect.current.translated;
    const y = pointer.current?.y ?? (rect ? rect.top + rect.height / 2 : 0);
    const isAfter = y > over.rect.top + over.rect.height / 2;
    return { stageId, index: index + (isAfter ? 1 : 0), hint: { overId, isAfter } };
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    setDragging((active.data.current?.book as StageBook | undefined) ?? items.find((i) => i.id === active.id)?.book ?? null);
  };

  const handleDragMove = (event: DragMoveEvent) => {
    const drop = getDrop(event);
    setTargetColumn(drop ? columnId(drop.stageId) : null);
    setHint((prev) =>
      prev?.overId === drop?.hint?.overId && prev?.isAfter === drop?.hint?.isAfter ? prev : drop?.hint ?? null
    );
  };

  const resetDrag = () => {
    setDragging(null);
    setTargetColumn(null);
    setHint(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const drop = getDrop(event);
    resetDrag();
    if (!drop) return;
    const book = event.active.data.current?.book as StageBook | undefined;
    if (book) {
      putBook(book, drop.stageId, drop.index);
      return;
    }
    const moving = items.find((i) => i.id === event.active.id);
    const isSamePlace = event.active.id === event.over?.id || (moving?.stageId === drop.stageId && drop.index === undefined);
    if (moving && !isSamePlace) moveItem(moving.id, drop.stageId, drop.index);
  };

  const renderBook = (book: StageBook) => {
    const item = findRoadmapItem(items, book);
    return (
      <PickableBookCard
        key={stageBookKey(book)}
        book={book}
        stageIndex={item ? stages.findIndex((s) => s.id === item.stageId) : null}
        activeIndex={activeIndex}
        onPick={() => activeStageId && putBook(book, activeStageId)}
      />
    );
  };

  return (
    <DndContext
      id={`roadmap-${roadmap.id}`}
      sensors={sensors}
      collisionDetection={detectCollision}
      autoScroll={{ threshold: { x: 0.1, y: 0.1 } }}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onDragCancel={resetDrag}
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col xl:flex-row-reverse">
        <aside
          ref={panelRef}
          aria-label="수준별 큐레이팅 편집"
          className="flex shrink-0 flex-col bg-white max-xl:h-[42%] max-xl:border-b xl:w-[380px] xl:border-l"
        >
          <StagePanel roadmap={roadmap} activeStageId={activeStageId} targetColumn={targetColumn} hint={hint} onActivate={activateStage} />
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-white">
          <div className="shrink-0 space-y-3 border-b px-4 py-3 sm:px-5">
            <LibraryToolbar
              count={library.isLoading ? undefined : libraryBooks.length}
              placeholder="서재 도서와 새 도서 검색"
              inputRef={searchRef}
            >
              {searchQuery.trim() && !isSearching && otherBooks.length > 0 && libraryBooks.length > 0 && (
                <button
                  type="button"
                  onClick={() => newBooksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  새 도서 {otherBooks.length}권 <ArrowDown className="h-3 w-3" />
                </button>
              )}
            </LibraryToolbar>
            {activeStageId && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600" role="group" aria-label="담을 단계">
                {stages.map((stage, i) => (
                  <button
                    key={stage.id}
                    type="button"
                    aria-pressed={i === activeIndex}
                    onClick={() => setPickedStageId(stage.id)}
                    className={cn('rounded-full border px-2.5 py-1 font-semibold', i === activeIndex ? 'text-white' : 'border-slate-200 text-slate-500 hover:border-slate-400')}
                    style={i === activeIndex ? { backgroundColor: stageColor(i), borderColor: stageColor(i) } : undefined}
                  >
                    {i + 1}단계
                  </button>
                ))}
                <span className="ml-1">도서를 누르면 선택한 단계에 담깁니다. 끌어서 놓아도 됩니다.</span>
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto scrollbar-thin p-4 sm:p-5">
            {library.isLoading ? (
              <div className={GRID}>{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-60 rounded-xl" />)}</div>
            ) : library.isError ? (
              <p className="py-10 text-center text-sm text-slate-500">
                서재 도서를 불러오지 못했습니다.{' '}
                <Button size="sm" variant="outline" onClick={() => library.refetch()}>다시 시도</Button>
              </p>
            ) : libraryBooks.length > 0 ? (
              <div className={GRID}>{libraryBooks.map(renderBook)}</div>
            ) : (
              <p className="py-4 text-center text-sm text-slate-500">서재에 맞는 도서가 없습니다.</p>
            )}

            {searchQuery.trim() && (
              <section ref={newBooksRef} aria-label="새 도서" className="space-y-3 border-t pt-5">
                <h2 className="text-sm font-bold text-slate-700">새 도서</h2>
                {isSearching ? (
                  <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> 찾는 중입니다.</p>
                ) : search.isError ? (
                  <p className="text-sm text-slate-500">
                    새 도서를 검색하지 못했습니다.{' '}
                    <Button size="sm" variant="outline" onClick={() => search.refetch()}>다시 시도</Button>
                  </p>
                ) : otherBooks.length > 0 ? (
                  <div className={GRID}>{otherBooks.map(renderBook)}</div>
                ) : (
                  <p className="text-sm text-slate-500">더 찾은 도서가 없습니다.</p>
                )}
              </section>
            )}
          </div>
        </main>
      </div>

      <DragOverlay dropAnimation={null} style={{ width: 'auto', height: 'auto' }}>
        {dragging && (
          <div className="flex w-56 cursor-grabbing items-center gap-2 rounded-lg border border-slate-400 bg-white p-1.5 shadow-xl">
            <MiniCover thumbnail={dragging.thumbnail} />
            <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900">{dragging.title}</span>
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
