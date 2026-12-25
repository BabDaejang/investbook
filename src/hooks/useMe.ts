import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export interface Me {
  user: { id: string; nickname: string | null; email: string; isAdmin: boolean } | null;
  favoriteBookIds: string[];
}

async function readError(res: Response, fallback: string) {
  const data = await res.json().catch(() => ({}));
  return new Error(data.error || fallback);
}

export function useMe() {
  const query = useQuery<Me>({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await fetch('/api/me');
      if (!res.ok) throw await readError(res, '로그인 정보를 불러오지 못했습니다.');
      return res.json();
    },
  });
  const user = query.data?.user ?? null;
  return {
    user,
    isAdmin: !!user?.isAdmin,
    isLoading: query.isLoading,
    favoriteBookIds: query.data?.favoriteBookIds ?? [],
    /** 등록자·작성자 본인이거나 관리자인지 */
    canManage: (ownerId?: string | null) => !!user && (user.isAdmin || user.id === ownerId),
  };
}

export function startLogin() {
  const next = `${window.location.pathname}${window.location.search}`;
  const loginPath = `/api/auth/google?next=${encodeURIComponent(next)}`;
  const ua = navigator.userAgent;

  // 구글은 앱 내장 브라우저에서의 로그인을 차단하므로 외부 브라우저로 연다.
  if (/KAKAOTALK/i.test(ua)) {
    const url = encodeURIComponent(window.location.origin + loginPath);
    window.location.href = `kakaotalk://web/openExternal?url=${url}`;
    return;
  }
  if (/NAVER\(inapp|Instagram|FBAN|FBAV|\bLine\//i.test(ua)) {
    toast.error('앱 내 브라우저에서는 구글 로그인을 할 수 없습니다. Chrome이나 Safari에서 열어 주세요.');
    return;
  }
  window.location.href = loginPath;
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) throw await readError(res, '로그아웃에 실패했습니다.');
    },
    onSuccess: () => {
      queryClient.setQueryData<Me>(['me'], { user: null, favoriteBookIds: [] });
      toast.success('로그아웃되었습니다.');
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateNickname() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (nickname: string) => {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname }),
      });
      if (!res.ok) throw await readError(res, '닉네임 저장에 실패했습니다.');
      return res.json() as Promise<{ nickname: string }>;
    },
    onSuccess: ({ nickname }) => {
      queryClient.setQueryData<Me>(['me'], (old) =>
        old?.user ? { ...old, user: { ...old.user, nickname } } : old
      );
      queryClient.invalidateQueries({ queryKey: ['books'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ bookId, favorite }: { bookId: string; favorite: boolean }) => {
      const res = await fetch(`/api/books/${bookId}/favorite`, { method: favorite ? 'PUT' : 'DELETE' });
      if (!res.ok) throw await readError(res, '즐겨찾기 변경에 실패했습니다.');
    },
    onMutate: async ({ bookId, favorite }) => {
      await queryClient.cancelQueries({ queryKey: ['me'] });
      queryClient.setQueryData<Me>(['me'], (old) => {
        if (!old) return old;
        const others = old.favoriteBookIds.filter((id) => id !== bookId);
        return { ...old, favoriteBookIds: favorite ? [...others, bookId] : others };
      });
    },
    onError: (err) => toast.error(err.message),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['me'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useUserProfile(id: string) {
  return useQuery({
    queryKey: ['users', id],
    queryFn: async () => {
      const res = await fetch(`/api/users/${id}`);
      if (res.status === 404) return null;
      if (!res.ok) throw await readError(res, '사용자 정보를 불러오지 못했습니다.');
      return res.json();
    },
  });
}
