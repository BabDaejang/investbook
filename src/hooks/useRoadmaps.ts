import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { CurationNoteItem } from '@/components/book/CurationNotes';

interface PublicUser { id: string; nickname: string | null }

export interface RoadmapStage {
  id: string;
  title: string;
  description: string | null;
}

export interface RoadmapItem {
  id: string;
  bookId: string;
  stageId: string | null;
  addedById: string | null;
  addedBy: PublicUser | null;
  book: {
    id: string;
    isbn: string | null;
    title: string;
    authors: string;
    publisher: string | null;
    thumbnail: string | null;
    curationNotes: CurationNoteItem[];
  };
}

export interface RoadmapSummary {
  id: string;
  title: string;
  description: string | null;
  stages: RoadmapStage[];
  items: Pick<RoadmapItem, 'id' | 'bookId' | 'stageId' | 'addedById'>[];
}

export interface RoadmapDetail extends Omit<RoadmapSummary, 'items'> {
  items: RoadmapItem[];
}

async function request<T = void>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/roadmaps${path}`, {
    method,
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || '요청을 처리하지 못했습니다.');
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export function useRoadmaps() {
  return useQuery({
    queryKey: ['roadmaps'],
    queryFn: () => request<RoadmapSummary[]>('GET', ''),
  });
}

export function useRoadmap(id: string) {
  return useQuery({
    queryKey: ['roadmaps', id],
    queryFn: () => request<RoadmapDetail>('GET', `/${id}`),
    retry: 1,
  });
}

/** 변경 후 목록과 상세를 함께 갱신하고, 실패하면 알림을 띄운다. */
function useRoadmapMutation<V, T = void>(mutationFn: (variables: V) => Promise<T>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['roadmaps'] }),
  });
}

export const useCreateRoadmap = () =>
  useRoadmapMutation((v: { title: string; description: string }) => request<{ id: string }>('POST', '', v));

export const useUpdateRoadmap = () =>
  useRoadmapMutation(({ id, ...body }: { id: string; title: string; description: string }) =>
    request('PATCH', `/${id}`, body)
  );

export const useDeleteRoadmap = () => useRoadmapMutation((id: string) => request('DELETE', `/${id}`));

export const useAddStage = () =>
  useRoadmapMutation((roadmapId: string) => request('POST', `/${roadmapId}/stages`, {}));

export const useUpdateStage = () =>
  useRoadmapMutation(({ id, ...body }: { id: string; title: string; description: string }) =>
    request('PATCH', `/stages/${id}`, body)
  );

export const useDeleteStage = () => useRoadmapMutation((id: string) => request('DELETE', `/stages/${id}`));

export const useAddRoadmapItem = () =>
  useRoadmapMutation(
    ({ roadmapId, ...body }: { roadmapId: string; bookId: string; stageId?: string | null }) =>
      request('POST', `/${roadmapId}/items`, body)
  );

export const useRemoveRoadmapItem = () => useRoadmapMutation((id: string) => request('DELETE', `/items/${id}`));

/** 방금 뺀 도서를 되돌린다. index를 주면(관리자) 원래 순서로 돌려놓는다. */
export function useRestoreRoadmapItem() {
  const queryClient = useQueryClient();
  return useRoadmapMutation(
    async ({ roadmapId, bookId, stageId, index }: { roadmapId: string; bookId: string; stageId: string | null; index?: number }) => {
      const { id } = await request<{ id: string }>('POST', `/${roadmapId}/items`, { bookId, stageId });
      if (index === undefined) return;
      const roadmap = queryClient.getQueryData<RoadmapSummary[]>(['roadmaps'])?.find((r) => r.id === roadmapId);
      const itemIds = (roadmap?.items ?? []).filter((i) => i.stageId === stageId && i.bookId !== bookId).map((i) => i.id);
      itemIds.splice(index, 0, id);
      await request('PUT', `/${roadmapId}/layout`, { columns: [{ stageId, itemIds }] });
    }
  );
}

/** 도서를 다른 단계나 위치로 옮긴다. 화면에 먼저 반영하고 바뀐 단계만 저장한다. */
export function useMoveRoadmapItem(roadmapId: string) {
  const queryClient = useQueryClient();
  const key = ['roadmaps', roadmapId];

  const save = useMutation({
    // 연달아 옮겨도 순서대로 저장되도록 한 줄로 처리한다
    scope: { id: `roadmap-layout-${roadmapId}` },
    mutationFn: (columns: { stageId: string | null; itemIds: string[] }[]) =>
      request('PUT', `/${roadmapId}/layout`, { columns }),
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => {
      // 뒤이어 저장할 이동이 남아 있으면 마지막 저장 후에 한 번만 갱신한다
      if (queryClient.isMutating({ mutationKey: ['roadmap-layout', roadmapId] }) === 1) {
        queryClient.invalidateQueries({ queryKey: ['roadmaps'] });
      }
    },
    mutationKey: ['roadmap-layout', roadmapId],
  });

  return async (itemId: string, stageId: string | null, index?: number) => {
    await queryClient.cancelQueries({ queryKey: key });
    const data = queryClient.getQueryData<RoadmapDetail>(key);
    const moving = data?.items.find((i) => i.id === itemId);
    if (!data || !moving) return;

    const target = data.items.filter((i) => i.stageId === stageId && i.id !== itemId);
    target.splice(index ?? target.length, 0, { ...moving, stageId });
    const others = data.items.filter((i) => i.stageId !== stageId && i.id !== itemId);
    queryClient.setQueryData<RoadmapDetail>(key, { ...data, items: [...others, ...target] });

    const columns = [{ stageId, itemIds: target.map((i) => i.id) }];
    if (moving.stageId !== stageId) {
      columns.push({
        stageId: moving.stageId,
        itemIds: others.filter((i) => i.stageId === moving.stageId).map((i) => i.id),
      });
    }
    save.mutate(columns);
  };
}

/** 단계에 담을 도서. id가 없으면 서재에 없는 새 도서이므로 먼저 등록한다. */
export interface StageBook {
  id?: string;
  isbn13?: string;
  title: string;
  authors: string[];
  publisher: string | null;
  thumbnail: string | null;
}

const PENDING_PREFIX = 'pending:';
export const isPendingItem = (item: RoadmapItem) => item.id.startsWith(PENDING_PREFIX);
export const stageBookKey = (book: StageBook) => book.id ?? (book.isbn13 || book.title);

export const findRoadmapItem = (items: RoadmapItem[], book: StageBook) =>
  items.find((i) => i.bookId === stageBookKey(book) || (!!book.isbn13 && i.book.isbn === book.isbn13));

async function registerBook(book: StageBook): Promise<string> {
  const res = await fetch('/api/books', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(book),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || '도서를 서재에 등록하지 못했습니다.');
  return data.id;
}

/** 서재 도서나 새 도서를 단계에 담는다. 화면에 먼저 넣고 뒤에서 저장한다. */
export function useAddBookToStage(roadmapId: string) {
  const queryClient = useQueryClient();
  const key = ['roadmaps', roadmapId];
  const mutationKey = ['roadmap-add', roadmapId];
  const updateItems = (update: (items: RoadmapItem[]) => RoadmapItem[]) =>
    queryClient.setQueryData<RoadmapDetail>(key, (old) => old && { ...old, items: update(old.items) });

  return useMutation({
    mutationKey,
    mutationFn: async ({ book, stageId, index }: { book: StageBook; stageId: string | null; index?: number }) => {
      const bookId = book.id ?? (await registerBook(book));
      const item = await request<{ id: string; bookId: string }>('POST', `/${roadmapId}/items`, { bookId, stageId });
      if (index !== undefined) {
        const pendingId = PENDING_PREFIX + stageBookKey(book);
        const items = queryClient.getQueryData<RoadmapDetail>(key)?.items ?? [];
        const itemIds = items.filter((i) => i.stageId === stageId).map((i) => (i.id === pendingId ? item.id : i.id));
        await request('PUT', `/${roadmapId}/layout`, { columns: [{ stageId, itemIds }] });
      }
      return item;
    },
    onMutate: async ({ book, stageId, index }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const bookKey = stageBookKey(book);
      const pending: RoadmapItem = {
        id: PENDING_PREFIX + bookKey,
        bookId: bookKey,
        stageId,
        addedById: null,
        addedBy: null,
        book: { ...book, id: bookKey, isbn: book.isbn13 ?? null, authors: JSON.stringify(book.authors), curationNotes: [] },
      };
      updateItems((items) => {
        const target = items.filter((i) => i.stageId === stageId);
        target.splice(index ?? target.length, 0, pending);
        return [...items.filter((i) => i.stageId !== stageId), ...target];
      });
    },
    onSuccess: (item, { book }) => {
      const pendingId = PENDING_PREFIX + stageBookKey(book);
      updateItems((items) => items.map((i) => (i.id === pendingId ? { ...i, id: item.id, bookId: item.bookId } : i)));
    },
    onError: (err: Error, { book }) => {
      updateItems((items) => items.filter((i) => i.id !== PENDING_PREFIX + stageBookKey(book)));
      toast.error(err.message);
    },
    onSettled: async (_data, _err, { book }) => {
      if (!book.id) queryClient.invalidateQueries({ queryKey: ['books'] });
      // 이어서 담는 중인 도서가 있으면 마지막 저장 후에 한 번만 갱신한다
      if (queryClient.isMutating({ mutationKey }) === 1) await queryClient.invalidateQueries({ queryKey: ['roadmaps'] });
    },
  });
}
