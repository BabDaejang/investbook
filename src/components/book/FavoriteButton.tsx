'use client';

import { Star } from 'lucide-react';
import { toast } from 'sonner';
import { startLogin, useMe, useToggleFavorite } from '@/hooks/useMe';
import { cn } from '@/lib/utils';

export function FavoriteButton({ bookId, className }: { bookId: string; className?: string }) {
  const { user, favoriteBookIds } = useMe();
  const toggleFavorite = useToggleFavorite();
  const isFavorite = favoriteBookIds.includes(bookId);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      toast.info('로그인하면 즐겨찾기를 할 수 있습니다.', {
        action: { label: '로그인', onClick: startLogin },
      });
      return;
    }
    toggleFavorite.mutate({ bookId, favorite: !isFavorite });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={toggleFavorite.isPending}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
      title={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-full bg-white/90 border border-slate-200 shadow-sm transition-colors hover:bg-white',
        className
      )}
    >
      <Star className={cn('h-4 w-4', isFavorite ? 'fill-amber-400 text-amber-500' : 'text-slate-400')} />
    </button>
  );
}
