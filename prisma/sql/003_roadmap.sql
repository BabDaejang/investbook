-- 수준별 큐레이팅(단계별 도서 안내) 테이블 추가. 기존 테이블은 변경하지 않는다.
BEGIN;

-- CreateTable
CREATE TABLE "Roadmap" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Roadmap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoadmapStage" (
    "id" TEXT NOT NULL,
    "roadmapId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL,

    CONSTRAINT "RoadmapStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoadmapItem" (
    "id" TEXT NOT NULL,
    "roadmapId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "stageId" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "reason" TEXT NOT NULL DEFAULT '',
    "addedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoadmapItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RoadmapStage_roadmapId_idx" ON "RoadmapStage"("roadmapId");

-- CreateIndex
CREATE INDEX "RoadmapItem_bookId_idx" ON "RoadmapItem"("bookId");

-- CreateIndex
CREATE INDEX "RoadmapItem_stageId_idx" ON "RoadmapItem"("stageId");

-- CreateIndex
CREATE INDEX "RoadmapItem_addedById_idx" ON "RoadmapItem"("addedById");

-- CreateIndex
CREATE UNIQUE INDEX "RoadmapItem_roadmapId_bookId_key" ON "RoadmapItem"("roadmapId", "bookId");

-- AddForeignKey
ALTER TABLE "RoadmapStage" ADD CONSTRAINT "RoadmapStage_roadmapId_fkey" FOREIGN KEY ("roadmapId") REFERENCES "Roadmap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapItem" ADD CONSTRAINT "RoadmapItem_roadmapId_fkey" FOREIGN KEY ("roadmapId") REFERENCES "Roadmap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapItem" ADD CONSTRAINT "RoadmapItem_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapItem" ADD CONSTRAINT "RoadmapItem_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "RoadmapStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapItem" ADD CONSTRAINT "RoadmapItem_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- 앱은 Prisma(테이블 소유자)로만 접근하므로 정책 없이 RLS를 켜서 Supabase 공개 API 접근을 막는다.
ALTER TABLE "Roadmap" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RoadmapStage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RoadmapItem" ENABLE ROW LEVEL SECURITY;

COMMIT;
