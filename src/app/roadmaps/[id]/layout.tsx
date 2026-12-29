import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { roadmapImagePath, roadmapShareText } from '@/lib/roadmap';
import { SHARE_IMAGE_SIZE } from '@/lib/share';

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params;

  try {
    const roadmap = await prisma.roadmap.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        stages: { select: { id: true, title: true }, orderBy: { order: 'asc' } },
        items: {
          select: { stageId: true, book: { select: { id: true, thumbnail: true } } },
          orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });
    if (!roadmap) return {};

    const description = roadmapShareText(roadmap);
    return {
      title: roadmap.title,
      description,
      openGraph: {
        type: 'article',
        title: roadmap.title,
        description,
        images: [{ url: roadmapImagePath(roadmap), ...SHARE_IMAGE_SIZE }],
      },
    };
  } catch {
    return {};
  }
}

export default function RoadmapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
