'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { UserLink } from '@/components/user/UserLink';
import { useAddCurationNote, useDeleteCurationNote, useUpdateCurationNote } from '@/hooks/useBooks';
import { useMe } from '@/hooks/useMe';
import { cn } from '@/lib/utils';

export interface CurationNoteItem {
  id: string;
  note: string;
  curator: string;
  authorId: string | null;
  author: { id: string; nickname: string | null } | null;
}

function NoteForm({
  label, initial = '', isPending, onSave, onCancel,
}: { label: string; initial?: string; isPending: boolean; onSave: (note: string) => void; onCancel?: () => void }) {
  const [note, setNote] = useState(initial);
  return (
    <div className="space-y-1.5">
      <Textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="도서 추천 이유나 핵심 메모를 입력하세요."
        aria-label={label}
        className="h-24 resize-none bg-white text-sm leading-relaxed"
        autoFocus
      />
      <div className="flex justify-end gap-1.5">
        {onCancel && <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onCancel}>취소</Button>}
        <Button
          type="button"
          size="sm"
          className="h-7 text-xs"
          disabled={isPending || !note.trim() || note.trim() === initial}
          onClick={() => onSave(note)}
        >
          메모 저장
        </Button>
      </div>
    </div>
  );
}

interface CurationNotesProps {
  book: { id: string; title: string; curationNotes: CurationNoteItem[] };
  /** 메모 목록의 최대 높이. 넘치면 목록 안에서 스크롤한다 */
  listClassName?: string;
  /** 새 메모 입력창을 처음부터 펼쳐 둔다 */
  isFormOpen?: boolean;
}

/** 도서의 큐레이션 메모를 보고, 로그인했으면 새 메모를 추가한다. 메모는 도서 상세 화면과 같은 것이다. */
export function CurationNotes({ book, listClassName = 'max-h-52', isFormOpen = false }: CurationNotesProps) {
  const { user, canManage } = useMe();
  const addNote = useAddCurationNote();
  const updateNote = useUpdateCurationNote();
  const deleteNote = useDeleteCurationNote();
  const [isAdding, setIsAdding] = useState(isFormOpen);
  const [formKey, setFormKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const notes = book.curationNotes;
  const onError = (err: Error) => { toast.error(err.message); };

  return (
    <div className="space-y-2">
      {notes.length > 0 ? (
        <ul
          tabIndex={0}
          aria-label={`${book.title} 큐레이션 메모`}
          className={cn('space-y-3 overflow-y-auto scroll-hint pr-2', listClassName)}
        >
          {notes.map((n) => (
            <li key={n.id}>
              <div className="flex items-center gap-2 text-xs">
                {n.author
                  ? <UserLink user={n.author} className="font-semibold text-slate-700" />
                  : <span className="font-semibold text-slate-700">{n.curator || '이름 없음'}</span>}
                {canManage(n.authorId) && editingId !== n.id && (
                  <span className="ml-auto flex shrink-0 gap-2 text-[11px] text-slate-400">
                    <button type="button" onClick={() => setEditingId(n.id)} className="hover:text-slate-700 hover:underline">수정</button>
                    <button
                      type="button"
                      onClick={() => confirm('이 메모를 삭제할까요?') && deleteNote.mutate({ noteId: n.id, bookId: book.id }, { onError })}
                      className="hover:text-red-600 hover:underline"
                    >
                      삭제
                    </button>
                  </span>
                )}
              </div>
              {editingId === n.id ? (
                <NoteForm
                  label="메모 수정"
                  initial={n.note}
                  isPending={updateNote.isPending}
                  onCancel={() => setEditingId(null)}
                  onSave={(note) => updateNote.mutate({ noteId: n.id, bookId: book.id, note }, { onSuccess: () => setEditingId(null), onError })}
                />
              ) : (
                <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{n.note}</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-slate-400">큐레이션 메모가 아직 없습니다.</p>
      )}

      {user && (isAdding ? (
        <NoteForm
          key={formKey}
          label="새 메모"
          isPending={addNote.isPending}
          onCancel={isFormOpen ? undefined : () => setIsAdding(false)}
          onSave={(note) => addNote.mutate({ bookId: book.id, note }, {
            onSuccess: () => {
              toast.success('큐레이션 메모를 추가했습니다.');
              setFormKey((k) => k + 1);
              setIsAdding(isFormOpen);
            },
            onError,
          })}
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          aria-label={`${book.title} 메모 추가`}
          className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
        >
          <Plus className="h-3.5 w-3.5" /> 메모 추가
        </button>
      ))}
    </div>
  );
}
