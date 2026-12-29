'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Check, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useBooks } from '@/hooks/useBooks';
import { useAddRoadmapItem, type RoadmapDetail } from '@/hooks/useRoadmaps';
import { getHighResThumbnail } from '@/lib/bookImage';
import { filterLibraryBooks, parseAuthors } from '@/lib/librarySearch';

const MAX_RESULTS = 40;

interface AddBookDialogProps {
  roadmap: RoadmapDetail;
  stageId: string;
  stageLabel: string;
  onClose: () => void;
}

export function AddBookDialog({ roadmap, stageId, stageLabel, onClose }: AddBookDialogProps) {
  const [query, setQuery] = useState('');
  const { data: books, isLoading } = useBooks({ sort: 'title_asc' });
  const addItem = useAddRoadmapItem();
  const addedIds = new Set(roadmap.items.map((i) => i.bookId));
  const results = useMemo(() => filterLibraryBooks<any>(books || [], query), [books, query]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[80dvh] flex-col p-5 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">{stageLabel}에 도서 추가</DialogTitle>
          <DialogDescription className="text-xs">연구회 서재에 등록된 도서에서 고릅니다. 여러 권을 이어서 추가할 수 있습니다.</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="제목, 저자, 분류로 검색"
            aria-label="추가할 도서 검색"
            className="h-9 pl-9"
            autoFocus
          />
        </div>
        <ul className="min-h-0 flex-1 divide-y overflow-y-auto scrollbar-thin">
          {results.slice(0, MAX_RESULTS).map((book) => {
            const isAdded = addedIds.has(book.id);
            return (
              <li key={book.id} className="flex items-center gap-3 py-2 pr-2">
                <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded border bg-slate-100">
                  {book.thumbnail && <Image src={getHighResThumbnail(book.thumbnail)} alt="" fill className="object-cover" sizes="40px" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{book.title}</p>
                  <p className="truncate text-xs text-slate-500">{parseAuthors(book.authors).join(', ')}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isAdded || addItem.isPending}
                  onClick={() => addItem.mutate({ roadmapId: roadmap.id, bookId: book.id, stageId })}
                  aria-label={isAdded ? `${book.title} 담김` : `${book.title} 추가`}
                  className="h-7 shrink-0 text-xs"
                >
                  {isAdded ? <><Check className="mr-1 h-3 w-3" />담김</> : <><Plus className="mr-1 h-3 w-3" />추가</>}
                </Button>
              </li>
            );
          })}
          {!isLoading && results.length === 0 && (
            <li className="py-10 text-center text-sm text-slate-400">서재에 맞는 도서가 없습니다.</li>
          )}
          {results.length > MAX_RESULTS && (
            <li className="py-3 text-center text-xs text-slate-400">
              {results.length}권 중 {MAX_RESULTS}권을 표시했습니다. 검색어로 좁혀 주세요.
            </li>
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
