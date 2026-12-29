import { prisma } from '@/lib/prisma';
import { stageColor } from '@/lib/roadmap';
import { SHARE_IMAGE_SIZE, SITE_LABEL } from '@/lib/share';
import { loadCover, shareImageResponse } from '@/lib/shareImage';

const PADDING = 40;
const GAP = 16;
const COVER_GAP = 8;
const COVER_RATIO = 1.42;
const MAX_COVER_WIDTH = 220;
const MIN_COVER_WIDTH = 64;
/** 단계 칸의 좌우 안쪽 여백과 테두리 */
const COLUMN_CHROME = 28;
/** 이보다 단계가 많으면 칸이 좁아 단계 이름을 뺀다 */
const MAX_TITLED_STAGES = 5;
/** 제목 줄과 단계 이름 줄을 뺀, 표지가 들어갈 높이 */
const COVER_AREA_HEIGHT = 356;
/**
 * 도서가 많은 단계에 칸을 넓게 주면서, 모든 단계가 들어가는 범위에서 표지를 가장 크게 놓는다.
 * 가장 작은 크기로도 넘치면 단계마다 보여줄 수를 limit까지 줄인다.
 */
function layoutStages(counts: number[]) {
  const available = SHARE_IMAGE_SIZE.width - PADDING * 2 - GAP * (counts.length - 1) - COLUMN_CHROME * counts.length;
  const minWidth = counts.length > MAX_TITLED_STAGES ? 96 : 150;
  for (let limit = Math.max(1, ...counts); limit > 0; limit--) {
    for (let width = MAX_COVER_WIDTH; width >= MIN_COVER_WIDTH; width -= 2) {
      const height = Math.floor(width * COVER_RATIO);
      const rows = Math.floor((COVER_AREA_HEIGHT + COVER_GAP) / (height + COVER_GAP));
      const columns = counts.map((count) => {
        const perRow = Math.ceil(Math.min(count, limit) / rows);
        return Math.max(minWidth, perRow * (width + COVER_GAP) - COVER_GAP);
      });
      if (columns.reduce((sum, w) => sum + w, 0) <= available) return { width, height, limit, columns };
    }
  }
  return { width: MIN_COVER_WIDTH, height: Math.floor(MIN_COVER_WIDTH * COVER_RATIO), limit: 1, columns: counts.map(() => minWidth) };
}

/** 큐레이팅 링크를 공유할 때 쓰는 썸네일. 보기 화면처럼 단계별 표지를 보여준다. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const roadmap = await prisma.roadmap.findUnique({
      where: { id },
      select: {
        title: true,
        stages: { select: { id: true, title: true }, orderBy: { order: 'asc' } },
        items: {
          where: { stageId: { not: null } },
          select: { id: true, stageId: true, book: { select: { title: true, thumbnail: true } } },
          orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });
    if (!roadmap) return new Response('Not found', { status: 404 });

    const stages = roadmap.stages.map((stage) => ({
      ...stage,
      items: roadmap.items.filter((item) => item.stageId === stage.id),
    }));
    const cover = layoutStages(stages.map((stage) => stage.items.length));
    // 다 들어가지 않으면 마지막 칸에 남은 권수를 쓴다
    const shown = (items: (typeof stages)[number]['items']) =>
      items.length > cover.limit ? items.slice(0, cover.limit - 1) : items;

    const loaded = await Promise.all(
      stages.flatMap((s) => shown(s.items)).map(async (item) => ({ item, src: await loadCover(item.book.thumbnail) }))
    );
    const covers = new Map(loaded.map(({ item, src }) => [item.id, src]));
    const isComplete = loaded.every(({ item, src }) => src || !item.book.thumbnail);
    const coverBox = {
      display: 'flex', alignItems: 'center', justifyContent: 'center', width: cover.width, height: cover.height, borderRadius: 6,
    } as const;

    return shareImageResponse(
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: PADDING, background: '#F8FAFC', fontFamily: 'Pretendard' }}>
          <div style={{ display: 'flex', fontSize: 24, color: '#64748B' }}>{SITE_LABEL} · 수준별 큐레이팅</div>
          <div style={{ display: 'block', width: SHARE_IMAGE_SIZE.width - PADDING * 3, marginTop: 4, marginBottom: 18, fontSize: 52, lineHeight: 1.2, color: '#0F172A', lineClamp: 1 }}>
            {roadmap.title}
          </div>
          <div style={{ display: 'flex', flex: 1, gap: GAP }}>
            {stages.map((stage, i) => {
              const items = shown(stage.items);
              const rest = stage.items.length - items.length;
              return (
                <div key={stage.id} style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, width: cover.columns[i] + COLUMN_CHROME, padding: 12, border: `2px solid ${stageColor(i)}`, borderRadius: 16, background: '#FFFFFF' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 38, marginBottom: 10, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', flexShrink: 0, padding: '3px 12px', borderRadius: 999, background: stageColor(i), color: '#FFFFFF', fontSize: 24 }}>
                      {`${i + 1}단계`}
                    </div>
                    {stages.length <= MAX_TITLED_STAGES && <div style={{ display: 'block', flex: 1, fontSize: 26, color: '#0F172A', lineClamp: 1 }}>{stage.title}</div>}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: COVER_GAP }}>
                    {items.map((item) => {
                      const src = covers.get(item.id);
                      return src ? (
                        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
                        <img key={item.id} src={src} width={cover.width} height={cover.height} style={{ objectFit: 'cover', borderRadius: 6 }} />
                      ) : (
                        <div key={item.id} style={{ ...coverBox, padding: 8, background: '#E2E8F0', color: '#475569', fontSize: 15 }}>
                          <div style={{ display: 'block', width: '100%', textAlign: 'center', lineClamp: 4 }}>{item.book.title}</div>
                        </div>
                      );
                    })}
                    {rest > 0 && <div style={{ ...coverBox, background: '#F1F5F9', color: '#475569', fontSize: 28 }}>{`+${rest}`}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>,
      isComplete
    );
  } catch (error) {
    console.error(error);
    return new Response('Failed to generate the image', { status: 500 });
  }
}
