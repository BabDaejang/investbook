import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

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
  reason: string;
  addedById: string | null;
  addedBy: PublicUser | null;
  book: {
    id: string;
    title: string;
    authors: string;
    publisher: string | null;
    thumbnail: string | null;
    curationNotes: { id: string; note: string; curator: string; author: PublicUser | null }[];
  };
}

export interface RoadmapSummary {
  id: string;
  title: string;
  description: string | null;
  stages: RoadmapStage[];
  items: Pick<RoadmapItem, 'id' | 'bookId' | 'stageId'>[];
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
    ({ roadmapId, ...body }: { roadmapId: string; bookId: string; stageId?: string | null; reason?: string }) =>
      request('POST', `/${roadmapId}/items`, body)
  );

export const useUpdateReason = () =>
  useRoadmapMutation(({ id, reason }: { id: string; reason: string }) =>
    request('PATCH', `/items/${id}`, { reason })
  );

export const useRemoveRoadmapItem = () => useRoadmapMutation((id: string) => request('DELETE', `/items/${id}`));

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
