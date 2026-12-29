'use client';

import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { CreateRoadmapButton } from '@/components/roadmap/CreateRoadmapButton';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/hooks/useMe';
import { useRoadmaps } from '@/hooks/useRoadmaps';
import { stageColor } from '@/lib/roadmap';

export default function RoadmapsPage() {
  const { isAdmin } = useMe();
  const { data: roadmaps, isLoading, isError } = useRoadmaps();

  return (
    <AppShell>
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl p-4 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">수준별 큐레이팅</h1>
              <p className="mt-1 text-sm text-slate-500">같은 주제의 도서를 난이도 순서대로 안내합니다.</p>
            </div>
            {isAdmin && <CreateRoadmapButton />}
          </div>

          {isLoading && <Skeleton className="h-40 w-full rounded-xl" />}
          {isError && <p className="py-20 text-center text-slate-500">목록을 불러오지 못했습니다.</p>}
          {roadmaps?.length === 0 && (
            <p className="rounded-xl border border-dashed bg-white py-16 text-center text-sm text-slate-500">아직 만들어진 큐레이팅이 없습니다.</p>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {roadmaps?.map((roadmap) => (
              <Link key={roadmap.id} href={`/roadmaps/${roadmap.id}`} className="block rounded-xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                <h2 className="text-lg font-bold text-slate-900">{roadmap.title}</h2>
                {roadmap.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{roadmap.description}</p>}
                <ol className="mt-4 space-y-1.5">
                  {roadmap.stages.map((stage, i) => (
                    <li key={stage.id} className="flex items-center gap-2 text-sm">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ backgroundColor: stageColor(i) }}>{i + 1}</span>
                      <span className="flex-1 truncate text-slate-700">{stage.title}</span>
                      <span className="text-xs text-slate-400">{roadmap.items.filter((item) => item.stageId === stage.id).length}권</span>
                    </li>
                  ))}
                </ol>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </AppShell>
  );
}
