import { ShareButtons } from '@/components/book/ShareButtons';
import type { RoadmapDetail } from '@/hooks/useRoadmaps';
import { roadmapImagePath, roadmapShareText } from '@/lib/roadmap';

/** 큐레이팅 링크를 공유한다. 편집·미리보기 화면에서도 방문자가 보는 주소를 보낸다. */
export function RoadmapShareButtons({ roadmap, className }: { roadmap: RoadmapDetail; className?: string }) {
  return (
    <ShareButtons
      title={roadmap.title}
      description={roadmapShareText(roadmap)}
      imagePath={roadmapImagePath(roadmap)}
      path={`/roadmaps/${roadmap.id}`}
      className={className}
    />
  );
}
