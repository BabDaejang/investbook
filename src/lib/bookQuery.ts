import { publicUserSelect } from '@/lib/auth';

/** 도서 목록 카드와 서재 내 검색에 필요한 관계 */
export const bookListInclude = {
  categories: { include: { category: true } },
  registeredBy: { select: publicUserSelect },
  curationNotes: { select: { note: true, curator: true, author: { select: publicUserSelect } } },
} as const;
