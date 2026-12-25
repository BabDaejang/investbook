export const NICKNAME_MAX = 20;

const RESERVED = /관리자|운영자|admin/i;

export function normalizeNickname(value: unknown): string {
  return typeof value === 'string' ? value.normalize('NFC').replace(/\s+/g, ' ').trim() : '';
}

/** 문제가 있으면 사용자에게 보여줄 메시지를, 없으면 null을 반환한다. */
export function validateNickname(nickname: string, isAdmin: boolean): string | null {
  if (nickname.length < 2 || nickname.length > NICKNAME_MAX) {
    return `닉네임은 2~${NICKNAME_MAX}자로 입력해 주세요.`;
  }
  if (!/^[\p{L}\p{N} ._-]+$/u.test(nickname)) {
    return '닉네임에는 글자, 숫자, 공백, 마침표, 밑줄(_), 붙임표(-)만 쓸 수 있습니다.';
  }
  if (!isAdmin && RESERVED.test(nickname)) return '사용할 수 없는 닉네임입니다.';
  return null;
}
