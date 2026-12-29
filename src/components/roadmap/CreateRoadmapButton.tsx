'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCreateRoadmap } from '@/hooks/useRoadmaps';
import { DEFAULT_STAGE_TITLES, DESCRIPTION_MAX, TITLE_MAX } from '@/lib/roadmap';

/** 관리자용: 새 수준별 큐레이팅을 만들고 편집 화면으로 이동한다. */
export function CreateRoadmapButton({ className }: { className?: string }) {
  const router = useRouter();
  const createRoadmap = useCreateRoadmap();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createRoadmap.mutate(
      { title, description },
      {
        onSuccess: ({ id }) => {
          setOpen(false);
          setTitle('');
          setDescription('');
          router.push(`/roadmaps/${id}?edit=1`);
        },
      }
    );
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} className={className}>
        <Plus className="h-4 w-4 mr-1" /> 새 큐레이팅 만들기
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="p-5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">새 수준별 큐레이팅</DialogTitle>
            <DialogDescription className="text-xs">
              {DEFAULT_STAGE_TITLES.map((t, i) => `${i + 1}단계 ${t}`).join(' → ')} 구성으로 만들어집니다. 단계 이름과 개수는 나중에 바꿀 수 있습니다.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="주제 (예: 주식 투자)"
              aria-label="주제"
              maxLength={TITLE_MAX}
              autoFocus
            />
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="누구를 위한 목록인지 소개해 주세요. (선택)"
              aria-label="소개"
              maxLength={DESCRIPTION_MAX}
              className="h-20 resize-none"
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>취소</Button>
              <Button type="submit" disabled={!title.trim() || createRoadmap.isPending}>만들기</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
