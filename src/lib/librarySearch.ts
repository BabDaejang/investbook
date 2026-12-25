export function parseAuthors(authors: unknown): string[] {
  if (Array.isArray(authors)) return authors;
  if (typeof authors !== 'string' || !authors) return [];
  try {
    const parsed = JSON.parse(authors);
    return Array.isArray(parsed) ? parsed : [authors];
  } catch {
    return [authors];
  }
}

const HANGUL_BASE = 0xac00;
const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const FINALS = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
// 겹받침은 뒤 자음이 다음 글자의 초성이 될 수 있다 (예: "닭" → "달ㄱ")
const COMPOUND_FINALS: Record<string, [string, string]> = {
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'], ㄼ: ['ㄹ', 'ㅂ'],
  ㄽ: ['ㄹ', 'ㅅ'], ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'], ㅄ: ['ㅂ', 'ㅅ'],
};

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function initialRange(initial: string): string {
  const start = HANGUL_BASE + INITIALS.indexOf(initial) * 588;
  return `[${initial}${String.fromCharCode(start)}-${String.fromCharCode(start + 587)}]`;
}

/** 입력 중인 마지막 글자가 완성되기 전에도 결과가 끊기지 않도록 하는 패턴 (예: "그" → "금", "글" → "그림"의 "그ㄹ") */
function lastCharPattern(char: string): string {
  if (INITIALS.includes(char)) return initialRange(char);

  const offset = char.charCodeAt(0) - HANGUL_BASE;
  if (offset < 0 || offset > 11171) return escapeRegExp(char);

  const finalIndex = offset % 28;
  if (finalIndex === 0) return `[${char}-${String.fromCharCode(char.charCodeAt(0) + 27)}]`;

  const open = HANGUL_BASE + offset - finalIndex;
  const final = FINALS[finalIndex];
  const [rest, moved] = COMPOUND_FINALS[final] ?? ['', final];
  const alternatives = [char];
  for (const [compound, [first]] of Object.entries(COMPOUND_FINALS)) {
    if (first === final) alternatives.push(String.fromCharCode(open + FINALS.indexOf(compound)));
  }
  if (INITIALS.includes(moved)) {
    alternatives.push(String.fromCharCode(open + FINALS.indexOf(rest)) + initialRange(moved));
  }
  return `(?:${alternatives.join('|')})`;
}

function tokenPattern(token: string): RegExp {
  const chars = [...token];
  const last = chars.pop()!;
  return new RegExp(escapeRegExp(chars.join('')) + lastCharPattern(last), 'i');
}

function searchableText(book: any): string {
  return [
    book.title,
    ...parseAuthors(book.authors),
    ...(book.categories || []).map((bc: any) => bc.category?.name),
    book.registeredBy?.nickname,
    book.publisher,
    book.isbn,
    book.description,
    book.toc,
    ...(book.curationNotes || []).flatMap((n: any) => [n.author?.nickname || n.curator, n.note]),
  ]
    .filter(Boolean)
    .join('\n')
    .normalize('NFC');
}

/** 서재에 등록된 도서에서 제목·저자·분류·키워드(출판사·소개·목차·메모)·등록자를 검색한다. 띄어 쓴 단어는 모두 포함해야 한다. */
export function filterLibraryBooks<T>(books: T[], query: string): T[] {
  const patterns = query.normalize('NFC').trim().split(/\s+/).filter(Boolean).map(tokenPattern);
  if (patterns.length === 0) return books;
  return books.filter((book) => {
    const text = searchableText(book);
    return patterns.every((pattern) => pattern.test(text));
  });
}
