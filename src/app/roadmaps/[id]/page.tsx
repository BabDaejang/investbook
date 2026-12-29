'use client';

import { Suspense, use } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Eye, Pencil } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { RoadmapEditor } from '@/components/roadmap/RoadmapEditor';
import { RoadmapView } from '@/components/roadmap/RoadmapView';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/hooks/useMe';
import { useRoadmap } from '@/hooks/useRoadmaps';

function RoadmapContent({ id }: { id: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAdmin, isLoading: isMeLoading } = useMe();
  const { data: roadmap, isLoading } = useRoadmap(id);
  // 관리자는 도서 추가와 단계 이동이 되는 화면을 바로 보고, 미리보기에서 방문자 화면을 확인한다
  const isPreview = useSearchParams().get('preview') === '1';
  const isEditing = isAdmin && !isPreview;

  if (isLoading || isMeLoading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (!roadmap) return <p className="py-20 text-center text-slate-500">큐레이팅을 찾을 수 없습니다.</p>;

  return (
    <>
      <Link href="/roadmaps" className="mb-3 inline-flex items-center text-xs text-slate-500 hover:text-slate-800">
        <ArrowLeft className="mr-1 h-3.5 w-3.5" /> 수준별 큐레이팅
      </Link>
      <div className="mb-3 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{roadmap.title}</h1>
          {roadmap.description && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{roadmap.description}</p>}
        </div>
        {isAdmin && (
          <Button
            variant={isEditing ? 'outline' : 'default'}
            className="shrink-0"
            onClick={() => router.replace(isEditing ? `${pathname}?preview=1` : pathname)}
          >
            {isEditing ? <><Eye className="mr-1 h-4 w-4" /> 방문자 화면 미리보기</> : <><Pencil className="mr-1 h-4 w-4" /> 편집 화면으로</>}
          </Button>
        )}
      </div>
      {isEditing ? <RoadmapEditor roadmap={roadmap} /> : <RoadmapView roadmap={roadmap} />}
    </>
  );
}

export default function RoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <AppShell>
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl p-4 sm:p-8">
          <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
            <RoadmapContent id={id} />
          </Suspense>
        </div>
      </main>
    </AppShell>
  );
}
