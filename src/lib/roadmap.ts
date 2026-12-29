import { contentVersion } from '@/lib/share';

export const DEFAULT_STAGE_TITLES = ['입문', '기초', '심화', '전문'];
export const MAX_STAGES = 8;

/** 단계 순서대로 쓰는 색. 흰 글자와 함께 써도 읽히는 명도로 골랐다. */
const STAGE_COLORS = ['#15803D', '#1D4ED8', '#B45309', '#DC2626', '#7E22CE', '#0E7490', '#BE185D', '#334155'];

export const stageColor = (index: number) => STAGE_COLORS[index % STAGE_COLORS.length];

export const cleanText = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

export const TITLE_MAX = 40;
export const DESCRIPTION_MAX = 500;

/** 공유할 때 제목 아래에 붙는 설명. 직접 쓴 설명이 없으면 단계별 권수로 대신한다. */
export const roadmapShareText = (roadmap: {
  description: string | null;
  stages: { id: string; title: string }[];
  items: { stageId: string | null }[];
}) =>
  roadmap.description?.trim() ||
  roadmap.stages
    .map((stage, i) => `${i + 1}단계 ${stage.title} ${roadmap.items.filter((item) => item.stageId === stage.id).length}권`)
    .join(' · ');

export const roadmapImagePath = (roadmap: {
  id: string;
  title: string;
  stages: { id: string; title: string }[];
  items: { stageId: string | null; book: { id: string; thumbnail: string | null } }[];
}) =>
  `/api/roadmaps/${roadmap.id}/image?v=${contentVersion([
    roadmap.title,
    roadmap.stages.map((stage) => [
      stage.title,
      roadmap.items.filter((item) => item.stageId === stage.id).map(({ book }) => [book.id, book.thumbnail]),
    ]),
  ])}`;
