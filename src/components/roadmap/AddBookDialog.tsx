'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Check, Loader2, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { StageBadge } from '@/components/roadmap/StageBadge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useBooks, useBookSearch, useSaveBook } from '@/hooks/useBooks';
import { useAddRoadmapItem, type RoadmapDetail } from '@/hooks/useRoadmaps';
import { getHighResThumbnail } from '@/lib/bookImage';
import { filterLibraryBooks, parseAuthors } from '@/lib/librarySearch';
import { cn } from '@/lib/utils';

const MAX_RESULTS = 40;
const SEARCH_DELAY_MS = 400;

interface LibraryBook {
  id: string;
  isbn: string | null;
  title: string;
  authors: string;
  publisher: string | null;
  thumbnail: string | null;
}

interface FoundBook {
  isbn13: string;
  title: string;
  authors: string[];
  publisher: string;
  thumbnail: string;
}

interface AddBookDialogProps {
  roadmap: RoadmapDetail;
  stageId: string;
  stageLabel: string;
  onClose: () => void;
}

function Message({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col items-center gap-3 py-12 text-center text-sm text-slate-500">{children}</div>;
}

const Loading = ({ children }: { children: React.ReactNode }) => (
  <Message><Loader2 className="h-5 w-5 animate-spin" />{children}</Message>
);

export function AddBookDialog({ roadmap, stageId, stageLabel, onClose }: AddBookDialogProps) {
  const [tab, setTab] = useState<'library' | 'new'>('library');
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [addingKey, setAddingKey] = useState<string | null>(null);

  // 방금 등록한 도서 (서재 목록이 갱신되기 전에 다시 등록하지 않도록 기억한다)
  const [newBookIds, setNewBookIds] = useState<Record<string, string>>({});

  const library = useBooks({ sort: 'title_asc' });
  const search = useBookSearch(tab === 'new' ? searchQuery : '');
  const saveBook = useSaveBook();
  const addItem = useAddRoadmapItem();

  // 외부 도서 검색은 입력이 잠시 멈춘 뒤에 요청한다
  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const libraryBooks: LibraryBook[] = useMemo(() => library.data ?? [], [library.data]);
  const matches = useMemo(() => filterLibraryBooks<LibraryBook>(libraryBooks, query), [libraryBooks, query]);
  const found: FoundBook[] = search.data?.items ?? [];
  const isSearching = query.trim() !== searchQuery || search.isLoading;

  const addToStage = async (key: string, title: string, getBookId: () => Promise<string>) => {
    setAddingKey(key);
    try {
      const bookId = await getBookId();
      await addItem.mutateAsync({ roadmapId: roadmap.id, bookId, stageId });
      toast.success(`${stageLabel}에 '${title}'을(를) 추가했습니다.`);
    } catch {
      // 오류 알림은 각 요청의 onError에서 띄운다
    } finally {
      setAddingKey(null);
    }
  };

  const registerNewBook = async (key: string, book: FoundBook) => {
    const saved = await saveBook.mutateAsync(book, { onError: (err) => toast.error(err.message) });
    setNewBookIds((prev) => ({ ...prev, [key]: saved.id }));
    return saved.id as string;
  };

  const renderRow = (
    key: string,
    book: { title: string; authors: string[]; publisher: string | null; thumbnail: string | null },
    registeredId: string | undefined,
    getBookId: () => Promise<string>
  ) => {
    const item = registeredId ? roadmap.items.find((i) => i.bookId === registeredId) : undefined;
    const isAdding = addingKey === key;
    return (
      <li key={key} className="flex items-center gap-3 py-2 pr-2">
        <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded border bg-slate-100">
          {book.thumbnail && <Image src={getHighResThumbnail(book.thumbnail)} alt="" fill className="object-cover" sizes="40px" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-800">{book.title}</p>
          <p className="truncate text-xs text-slate-500">
            {[book.authors.join(', '), book.publisher].filter(Boolean).join(' · ')}
          </p>
          {tab === 'new' && registeredId && <p className="text-[11px] text-emerald-700">서재에 등록된 도서</p>}
        </div>
        {item ? (
          <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
            <StageBadge index={roadmap.stages.findIndex((s) => s.id === item.stageId)} />
            <Check className="h-3.5 w-3.5" /> 담김
          </span>
        ) : (
          <Button
            size="sm"
            variant="outline"
            disabled={addingKey !== null}
            onClick={() => addToStage(key, book.title, getBookId)}
            aria-label={`${book.title} 추가`}
            className="h-8 shrink-0 text-xs"
          >
            {isAdding ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1 h-3.5 w-3.5" />}
            {isAdding ? '추가 중' : registeredId ? '추가' : '등록하고 추가'}
          </Button>
        )}
      </li>
    );
  };

  const renderLibrary = () => {
    if (library.isLoading) return <Loading>서재 도서를 불러오는 중입니다.</Loading>;
    if (library.isError) {
      return (
        <Message>
          서재 도서를 불러오지 못했습니다.
          <Button size="sm" variant="outline" onClick={() => library.refetch()}>다시 시도</Button>
        </Message>
      );
    }
    if (matches.length === 0) {
      return (
        <Message>
          서재에 맞는 도서가 없습니다.
          <Button size="sm" variant="outline" onClick={() => setTab('new')}>새 도서에서 찾기</Button>
        </Message>
      );
    }
    return (
      <ul className="divide-y">
        {matches.slice(0, MAX_RESULTS).map((book) =>
          renderRow(book.id, { ...book, authors: parseAuthors(book.authors) }, book.id, async () => book.id)
        )}
        {matches.length > MAX_RESULTS && (
          <li className="py-3 text-center text-xs text-slate-400">
            {matches.length}권 중 {MAX_RESULTS}권을 표시했습니다. 검색어로 좁혀 주세요.
          </li>
        )}
      </ul>
    );
  };

  const renderNew = () => {
    if (!query.trim()) return <Message>서재에 없는 도서의 제목이나 저자를 입력해 주세요.</Message>;
    // 등록 여부를 알아야 중복 등록을 막을 수 있으므로 서재 목록도 기다린다
    if (isSearching || library.isLoading) return <Loading>도서를 검색하는 중입니다.</Loading>;
    if (search.isError) {
      return (
        <Message>
          도서 검색에 실패했습니다.
          <Button size="sm" variant="outline" onClick={() => search.refetch()}>다시 시도</Button>
        </Message>
      );
    }
    if (found.length === 0) return <Message>검색 결과가 없습니다.</Message>;
    return (
      <ul className="divide-y">
        {found.map((book, i) => {
          const key = book.isbn13 || `${book.title}-${i}`;
          const registeredId = newBookIds[key] ?? libraryBooks.find((b) => b.isbn && b.isbn === book.isbn13)?.id;
          return renderRow(key, book, registeredId, async () =>
            registeredId ?? registerNewBook(key, book)
          );
        })}
      </ul>
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[80dvh] max-h-[720px] flex-col gap-3 p-5 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">{stageLabel}에 도서 추가</DialogTitle>
          <DialogDescription className="text-xs">
            {tab === 'library'
              ? '연구회 서재에 등록된 도서에서 고릅니다. 여러 권을 이어서 추가할 수 있습니다.'
              : '고른 도서는 연구회 서재에 등록되고 이 단계에 담깁니다. 분류는 도서 상세 화면에서 지정할 수 있습니다.'}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="도서 찾을 곳">
          {([['library', '연구회 서재'], ['new', '새 도서 찾기']] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={cn('rounded-md py-1.5 text-sm font-medium', tab === value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tab === 'library' ? '제목, 저자, 분류로 검색' : '제목, 저자, 출판사로 검색'}
            aria-label="추가할 도서 검색"
            className="h-9 pl-9"
            autoFocus
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          {tab === 'library' ? renderLibrary() : renderNew()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
