-- 등록자가 없는 도서를 대표 관리자 계정 소유로 지정한다. 여러 번 실행해도 안전하다.
-- 실행 전 <ADMIN_EMAIL>을 관리자 구글 이메일(소문자)로 바꾼다. 공개 레포이므로 바꾼 값은 커밋하지 않는다.
BEGIN;

INSERT INTO "User" ("id", "email", "nickname")
VALUES (gen_random_uuid()::text, '<ADMIN_EMAIL>', '연구회 관리자')
ON CONFLICT ("email") DO NOTHING;

UPDATE "Book"
SET "registeredById" = (SELECT "id" FROM "User" WHERE "email" = '<ADMIN_EMAIL>')
WHERE "registeredById" IS NULL;

COMMIT;
