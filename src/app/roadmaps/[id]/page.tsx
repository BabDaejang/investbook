'use client';

import { Suspense, use } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { ArrowLeft, Pencil } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { CurationWorkspace } from '@/components/roadmap/CurationWorkspace';
import { RoadmapShareButtons } from '@/components/roadmap/RoadmapShareButtons';
import { RoadmapView } from '@/components/roadmap/RoadmapView';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/hooks/useMe';
import { useRoadmap } from '@/hooks/useRoadmaps';

const Loading = () => <div className="flex-1 p-8"><Skeleton className="h-96 w-full rounded-xl" /></div>;

function RoadmapContent({ id }: { id: string }) {
  const pathname = usePathname();
  const isPreview = useSearchParams().get('preview') === '1';
  const { isAdmin, isLoading: isMeLoading } = useMe();
  const { data: roadmap, isLoading } = useRoadmap(id);

  if (isLoading || isMeLoading) return <Loading />;
  if (!roadmap) return <p className="flex-1 py-20 text-center text-slate-500">큐레이팅을 찾을 수 없습니다.</p>;
  // 관리자는 서재 옆에서 바로 편집하고, 미리보기에서 방문자 화면을 확인한다
  if (isAdmin && !isPreview) return <CurationWorkspace key={id} roadmap={roadmap} />;

  return (
    <main className="min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl p-4 sm:p-8">
        <Link href="/roadmaps" className="mb-3 inline-flex items-center text-xs text-slate-500 hover:text-slate-800">
          <ArrowLeft className="mr-1 h-3.5 w-3.5" /> 수준별 큐레이팅
        </Link>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{roadmap.title}</h1>
            {roadmap.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{roadmap.description}</p>}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <RoadmapShareButtons roadmap={roadmap} />
            {isAdmin && (
              <Link href={pathname} className={buttonVariants({ size: 'sm' })}>
                <Pencil className="mr-1 h-4 w-4" /> 편집으로 돌아가기
              </Link>
            )}
          </div>
        </div>
        <RoadmapView roadmap={roadmap} />
      </div>
    </main>
  );
}

export default function RoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <AppShell>
      <Suspense fallback={<Loading />}>
        <RoadmapContent id={id} />
      </Suspense>
    </AppShell>
  );
}
