import { cn } from '@/lib/utils';
import { stageColor } from '@/lib/roadmap';

/** 단계 색으로 칠한 "N단계" 표시. index가 -1이면 단계 배정 대기 */
export function StageBadge({ index, className }: { index: number; className?: string }) {
  return (
    <span
      className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold text-white shrink-0', className)}
      style={{ backgroundColor: index < 0 ? '#64748B' : stageColor(index) }}
    >
      {index < 0 ? '배정 대기' : `${index + 1}단계`}
    </span>
  );
}
