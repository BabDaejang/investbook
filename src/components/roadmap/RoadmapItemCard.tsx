'use client';

import Image from 'next/image';
import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { CurationNotes } from '@/components/book/CurationNotes';
import { UserLink } from '@/components/user/UserLink';
import { useMe } from '@/hooks/useMe';
import { useRemoveRoadmapItem, type RoadmapItem } from '@/hooks/useRoadmaps';
import { getHighResThumbnail } from '@/lib/bookImage';
import { parseAuthors } from '@/lib/librarySearch';
import { cn } from '@/lib/utils';

function Cover({ book, className }: { book: RoadmapItem['book']; className?: string }) {
  return (
    <Link
      href={`/books/${book.id}`}
      className={cn('relative block shrink-0 aspect-[3/4] overflow-hidden rounded-md border bg-slate-100 shadow-sm', className)}
      aria-label={`${book.title} 상세 보기`}
    >
      {book.thumbnail ? (
        <Image src={getHighResThumbnail(book.thumbnail)} alt="" fill className="object-cover" sizes="112px" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center"><BookOpen className="h-6 w-6 text-slate-300" /></span>
      )}
    </Link>
  );
}

/** 보기용 카드: 표지 옆에 도서의 큐레이션 메모를 모두 보여주고, 많으면 카드 안에서 스크롤한다. */
export function RoadmapItemCard({ item, color }: { item: RoadmapItem; color: string }) {
  const { book } = item;
  const { canManage } = useMe();
  const removeItem = useRemoveRoadmapItem();

  return (
    <article className="flex gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <Cover book={book} className="w-20 sm:w-28 self-start" />
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="font-bold leading-snug text-slate-900 line-clamp-2">
          <Link href={`/books/${book.id}`} className="hover:text-blue-600 hover:underline">{book.title}</Link>
        </h3>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {[parseAuthors(book.authors).join(', '), book.publisher].filter(Boolean).join(' · ')}
        </p>

        <div className="mt-3 flex-1 border-l-2 pl-3" style={{ borderColor: color }}>
          <p className="mb-1.5 text-[11px] font-semibold" style={{ color }}>큐레이션 메모</p>
          <CurationNotes book={book} />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span className="truncate">{item.addedBy && <>추천 <UserLink user={item.addedBy} /></>}</span>
          {item.stageId === null && canManage(item.addedById) && (
            <button
              type="button"
              onClick={() => confirm(`'${book.title}'을(를) 이 목록에서 뺄까요?`) && removeItem.mutate(item.id)}
              className="shrink-0 hover:text-red-600 hover:underline"
            >
              빼기
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
