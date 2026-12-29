import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { roadmapShareText } from '@/lib/roadmap';

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params;

  try {
    const roadmap = await prisma.roadmap.findUnique({
      where: { id },
      select: {
        title: true,
        description: true,
        stages: { select: { id: true, title: true }, orderBy: { order: 'asc' } },
        items: { select: { stageId: true } },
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
        images: [{ url: '/og-image.png', width: 1200, height: 630 }],
      },
    };
  } catch {
    return {};
  }
}

export default function RoadmapLayout({ children }: { children: React.ReactNode }) {
  return children;
}
