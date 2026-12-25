'use client';

import { use, useState } from 'react';
import { BookMarked, Pencil, Star } from 'lucide-react';
import { BookGrid } from '@/components/book/BookGrid';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { useMe, useUserProfile } from '@/hooks/useMe';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/uiStore';

export default function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user: me } = useMe();
  const { data: profile, isLoading, isError } = useUserProfile(id);
  const setNicknameDialogOpen = useUiStore((s) => s.setNicknameDialogOpen);
  const [tab, setTab] = useState<'books' | 'favorites'>('books');

  const tabs = [
    { key: 'books' as const, label: '등록한 책', icon: BookMarked, count: profile?.books.length },
    { key: 'favorites' as const, label: '즐겨찾기', icon: Star, count: profile?.favoriteBooks.length },
  ];

  return (
    <AppShell>
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden p-5">
        <div className="flex-1 flex flex-col bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 overflow-y-auto min-h-0">
          {!isLoading && !profile ? (
            <p className="py-20 text-center text-slate-500">
              {isError ? '사용자 정보를 불러오지 못했습니다.' : '사용자를 찾을 수 없습니다.'}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <h1 className="text-xl font-bold tracking-tight text-slate-800">
                  {profile ? profile.nickname || '닉네임 미설정' : '불러오는 중...'}
                </h1>
                {me?.id === id && (
                  <Button variant="outline" size="sm" onClick={() => setNicknameDialogOpen(true)} className="h-7 text-xs">
                    <Pencil className="h-3 w-3 mr-1" /> 닉네임 변경
                  </Button>
                )}
              </div>

              <div role="tablist" className="flex gap-1 border-b mb-6">
                {tabs.map(({ key, label, icon: Icon, count }) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                    className={cn(
                      'flex items-center gap-1.5 px-4 py-2 text-sm border-b-2 -mb-px transition-colors',
                      tab === key
                        ? 'border-slate-800 text-slate-900 font-semibold'
                        : 'border-transparent text-slate-500 hover:text-slate-700'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                    {count !== undefined && <span className="text-xs text-slate-400">{count}</span>}
                  </button>
                ))}
              </div>

              <BookGrid
                books={(tab === 'books' ? profile?.books : profile?.favoriteBooks) || []}
                isLoading={isLoading}
                emptyMessage={tab === 'books' ? '등록한 책이 없습니다.' : '즐겨찾기한 책이 없습니다.'}
              />
            </>
          )}
        </div>
      </main>
    </AppShell>
  );
}
