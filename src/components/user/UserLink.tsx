import Link from 'next/link';
import { cn } from '@/lib/utils';

interface UserLinkProps {
  user?: { id: string; nickname: string | null } | null;
  className?: string;
}

/** 누르면 해당 사용자의 등록 도서·즐겨찾기 페이지로 이동하는 닉네임 */
export function UserLink({ user, className }: UserLinkProps) {
  if (!user) return null;
  return (
    <Link
      href={`/users/${user.id}`}
      onClick={(e) => e.stopPropagation()}
      className={cn('font-medium text-slate-600 hover:text-blue-600 hover:underline', className)}
    >
      {user.nickname || '닉네임 미설정'}
    </Link>
  );
}
