This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 구글 로그인 설정

도서 열람은 누구나, 등록·메모·즐겨찾기는 구글 로그인 사용자만 할 수 있다. 등록된 도서의 수정·삭제는 등록자와 관리자, 분류 관리는 관리자만 할 수 있다.

### 1. Google Cloud OAuth 클라이언트

[Google Cloud Console](https://console.cloud.google.com/auth/clients)에서 "웹 애플리케이션" 클라이언트를 만들고 승인된 리디렉션 URI를 등록한다.

- `https://investbook-sage.vercel.app/api/auth/callback`
- `http://localhost:3000/api/auth/callback` (로컬 개발용)

동의 화면의 대상은 "외부"로 하고 게시 상태를 "프로덕션"으로 바꿔야 테스트 사용자 외의 계정도 로그인할 수 있다.

### 2. 환경변수

| 이름 | 설명 |
| --- | --- |
| `GOOGLE_CLIENT_ID` | OAuth 클라이언트 ID |
| `GOOGLE_CLIENT_SECRET` | OAuth 클라이언트 보안 비밀번호 |
| `ADMIN_EMAILS` | 관리자 구글 이메일. 쉼표로 구분 |
| `SESSION_SECRET` | (선택) 세션 서명 키. 없으면 `GOOGLE_CLIENT_SECRET`을 사용 |

`ADMIN_PASSWORD`, `ADMIN_SECRET`은 더 이상 쓰지 않는다.

### 3. DB 마이그레이션

새 코드를 배포하기 **전에** `prisma/sql/001_google_auth.sql`, `002_assign_existing_books.sql`, `003_roadmap.sql`(수준별 큐레이팅)을 순서대로 실행한다. `Book.password` 컬럼은 이전 버전으로 되돌릴 수 있도록 남겨 두었으므로, `prisma db push`를 실행하면 삭제 경고가 나온다.
