-- 구글 로그인 / 등록자 / 즐겨찾기 도입
-- 기존 테이블에는 NULL 허용 컬럼만 추가하므로 이전 버전 코드와 함께 동작한다.
-- "Book"."password" 컬럼은 더 이상 쓰지 않지만, 이전 버전으로 되돌릴 수 있도록 삭제하지 않는다.
BEGIN;

CREATE TABLE "User" (
  "id"        TEXT NOT NULL,
  "googleId"  TEXT,
  "email"     TEXT NOT NULL,
  "nickname"  TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_nickname_key" ON "User"("nickname");

CREATE TABLE "Favorite" (
  "userId"    TEXT NOT NULL,
  "bookId"    TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Favorite_pkey" PRIMARY KEY ("userId", "bookId"),
  CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Favorite_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Favorite_bookId_idx" ON "Favorite"("bookId");

ALTER TABLE "Book" ADD COLUMN "registeredById" TEXT;
ALTER TABLE "Book" ADD CONSTRAINT "Book_registeredById_fkey"
  FOREIGN KEY ("registeredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Book_registeredById_idx" ON "Book"("registeredById");

ALTER TABLE "CurationNote" ADD COLUMN "authorId" TEXT;
ALTER TABLE "CurationNote" ADD CONSTRAINT "CurationNote_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "CurationNote_authorId_idx" ON "CurationNote"("authorId");

-- 앱은 Prisma(테이블 소유자)로만 접근한다. 정책 없이 RLS를 켜서 Supabase 공개 API로
-- 이메일 등이 조회되는 것을 막는다.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Favorite" ENABLE ROW LEVEL SECURITY;

COMMIT;
