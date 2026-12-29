'use client';

import { RoadmapItemCard } from '@/components/roadmap/RoadmapItemCard';
import { StageBadge } from '@/components/roadmap/StageBadge';
import { useMe } from '@/hooks/useMe';
import type { RoadmapDetail } from '@/hooks/useRoadmaps';
import { stageColor } from '@/lib/roadmap';

/** 위에서 아래로 1단계 → 2단계 … 순서로 따라 내려가는 보기 화면 */
export function RoadmapView({ roadmap }: { roadmap: RoadmapDetail }) {
  const { user } = useMe();
  const { stages, items } = roadmap;
  const waiting = items.filter((i) => i.stageId === null);

  return (
    <>
      <nav aria-label="단계 바로가기" className="sticky top-0 z-10 -mx-1 mb-6 flex gap-2 overflow-x-auto bg-slate-50/95 px-1 py-2 backdrop-blur">
        {stages.map((stage, i) => (
          <button
            key={stage.id}
            type="button"
            onClick={() => document.getElementById(`stage-${stage.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="flex shrink-0 items-center gap-2 rounded-full border bg-white py-1 pl-1 pr-3 text-xs hover:shadow-sm"
            style={{ borderColor: stageColor(i) }}
          >
            <StageBadge index={i} />
            <span className="font-semibold text-slate-700">{stage.title}</span>
            <span className="text-slate-400">{items.filter((item) => item.stageId === stage.id).length}권</span>
          </button>
        ))}
      </nav>

      <ol>
        {stages.map((stage, i) => {
          const color = stageColor(i);
          const isLast = i === stages.length - 1;
          const stageItems = items.filter((item) => item.stageId === stage.id);
          return (
            <li key={stage.id} id={`stage-${stage.id}`} className="flex scroll-mt-14 gap-3 sm:gap-5">
              {/* 단계 번호와 다음 단계로 이어지는 선 */}
              <div className="flex flex-col items-center" aria-hidden="true">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-bold text-white shadow sm:h-12 sm:w-12 sm:text-xl" style={{ backgroundColor: color }}>
                  {i + 1}
                </span>
                {!isLast && (
                  <span className="w-1 flex-1 rounded-full" style={{ background: `linear-gradient(${color}, ${stageColor(i + 1)})` }} />
                )}
              </div>

              <section className="min-w-0 flex-1 pb-10">
                <div className="mb-4 flex min-h-9 flex-col justify-center sm:min-h-12">
                  <h2 className="text-lg font-bold text-slate-900">
                    <span style={{ color }}>{i + 1}단계</span> {stage.title}
                  </h2>
                  {stage.description && <p className="whitespace-pre-line text-sm text-slate-500">{stage.description}</p>}
                </div>
                {stageItems.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {stageItems.map((item) => <RoadmapItemCard key={item.id} item={item} color={color} />)}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-slate-300 py-6 text-center text-sm text-slate-400">아직 선정된 도서가 없습니다.</p>
                )}
              </section>
            </li>
          );
        })}
      </ol>

      {/* 아직 검토 전인 추천이므로 로그인한 회원에게만 보여준다 */}
      {user && waiting.length > 0 && (
        <section className="mt-2 rounded-xl border-2 border-dashed border-slate-300 p-4">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-600">
            <StageBadge index={-1} /> 관리자가 단계를 정하면 위 목록에 나타납니다.
          </h2>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {waiting.map((item) => <RoadmapItemCard key={item.id} item={item} color="#64748B" />)}
          </div>
        </section>
      )}
    </>
  );
}
