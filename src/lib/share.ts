export const SITE_LABEL = '세종 금융경제교육 교사연구회';
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

/**
 * 썸네일 주소에 붙이는 값. 카카오톡은 이미지를 주소별로 저장해 두므로,
 * 썸네일에 나오는 내용이 바뀌면 주소도 바뀌게 한다.
 */
export function contentVersion(content: unknown) {
  const text = JSON.stringify(content);
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 33) ^ text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

/** 도서 썸네일에 싣는 글: 큐레이션 메모가 있으면 메모, 없으면 책 소개 */
export function bookShareExcerpt(book: { description: string | null; curationNotes: { note: string }[] }) {
  const note = book.curationNotes[0]?.note.trim();
  const text = note || book.description?.trim() || '';
  return { label: note ? '큐레이션 메모' : '책 소개', text: text.replace(/\s+/g, ' ').slice(0, 300) };
}

export const bookImagePath = (book: {
  id: string;
  title: string;
  authors: string;
  publisher: string | null;
  thumbnail: string | null;
  description: string | null;
  curationNotes: { note: string }[];
}) =>
  `/api/books/${book.id}/image?v=${contentVersion([book.title, book.authors, book.publisher, book.thumbnail, bookShareExcerpt(book)])}`;
