import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ReactElement } from 'react';
import { ImageResponse } from 'next/og';
import { getHighResThumbnail } from '@/lib/bookImage';
import { SHARE_IMAGE_SIZE } from '@/lib/share';

const MAX_IMAGE_BYTES = 5_000_000;

// 표지 주소는 도서를 등록한 사람이 보낸 값이므로, 표지를 제공하는 곳에만 요청한다
const COVER_HOSTS = ['shopping-phinf.pstatic.net', '.kakaocdn.net', '.daumcdn.net'];
const isCoverHost = (host: string) => COVER_HOSTS.some((h) => (h.startsWith('.') ? host.endsWith(h) : host === h));

/** 표지를 받아 data URI로 바꾼다. 받지 못하면 null (그 자리에 도서 제목을 쓴다). */
export async function loadCover(thumbnail: string | null) {
  if (!thumbnail) return null;
  try {
    const url = new URL(getHighResThumbnail(thumbnail));
    if (url.protocol !== 'https:' || !isCoverHost(url.hostname)) return null;
    const res = await fetch(url, { signal: AbortSignal.timeout(2500), redirect: 'error' });
    const type = res.headers.get('content-type')?.split(';')[0] ?? '';
    if (!res.ok || !['image/jpeg', 'image/png'].includes(type)) return null;
    const data = Buffer.from(await res.arrayBuffer());
    if (data.length > MAX_IMAGE_BYTES) return null;
    return `data:${type};base64,${data.toString('base64')}`;
  } catch {
    return null;
  }
}

/** 공유 썸네일을 PNG로 그린다. isComplete가 false면(표지를 받지 못했으면) 곧 다시 그리도록 짧게 저장한다. */
export async function shareImageResponse(element: ReactElement, isComplete: boolean) {
  const font = await readFile(join(process.cwd(), 'assets/fonts/Pretendard-Bold.woff'));
  return new ImageResponse(element, {
    ...SHARE_IMAGE_SIZE,
    fonts: [{ name: 'Pretendard', data: font, weight: 700, style: 'normal' }],
    headers: {
      'Cache-Control': isComplete ? 'public, max-age=3600, s-maxage=86400' : 'public, max-age=0, s-maxage=60',
    },
  });
}
