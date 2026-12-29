export const DEFAULT_STAGE_TITLES = ['입문', '기초', '심화', '전문'];
export const MAX_STAGES = 8;

/** 단계 순서대로 쓰는 색. 흰 글자와 함께 써도 읽히는 명도로 골랐다. */
const STAGE_COLORS = ['#15803D', '#1D4ED8', '#B45309', '#DC2626', '#7E22CE', '#0E7490', '#BE185D', '#334155'];

export const stageColor = (index: number) => STAGE_COLORS[index % STAGE_COLORS.length];

export const cleanText = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

export const TITLE_MAX = 40;
export const DESCRIPTION_MAX = 500;
export const REASON_MAX = 5000;
