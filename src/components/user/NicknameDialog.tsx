'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useLogout, useMe, useUpdateNickname } from '@/hooks/useMe';
import { NICKNAME_MAX } from '@/lib/nickname';
import { useUiStore } from '@/store/uiStore';

function NicknameForm({ current, onClose }: { current: string | null; onClose: () => void }) {
  const [value, setValue] = useState(current || '');
  const updateNickname = useUpdateNickname();
  const logout = useLogout();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateNickname.mutate(value, {
      onSuccess: () => {
        toast.success('닉네임이 저장되었습니다.');
        onClose();
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="닉네임"
        aria-label="닉네임"
        maxLength={NICKNAME_MAX}
        className="h-9 text-sm bg-slate-50 border-slate-200"
        autoFocus
      />
      {updateNickname.error && (
        <p role="alert" className="text-xs text-red-600">{updateNickname.error.message}</p>
      )}
      <DialogFooter className="gap-2 sm:gap-0">
        {current ? (
          <Button type="button" variant="outline" onClick={onClose} className="h-8 text-xs">취소</Button>
        ) : (
          <Button type="button" variant="outline" onClick={() => logout.mutate()} className="h-8 text-xs">로그아웃</Button>
        )}
        <Button
          type="submit"
          disabled={updateNickname.isPending || !value.trim()}
          className="h-8 text-xs bg-slate-900 hover:bg-slate-800 text-white"
        >
          {updateNickname.isPending ? '저장 중...' : '저장'}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function NicknameDialog() {
  const { user } = useMe();
  const { isNicknameDialogOpen, setNicknameDialogOpen } = useUiStore();

  // 닉네임이 없으면 설정할 때까지 닫을 수 없다
  const isRequired = !!user && !user.nickname;
  const close = () => setNicknameDialogOpen(false);

  return (
    <Dialog open={!!user && (isRequired || isNicknameDialogOpen)} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-xs p-5" showCloseButton={!isRequired}>
        <DialogHeader>
          <DialogTitle className="text-sm font-bold">{isRequired ? '닉네임 설정' : '닉네임 변경'}</DialogTitle>
          <DialogDescription className="text-xs">
            도서 등록자와 메모 작성자로 표시됩니다. 언제든지 바꿀 수 있습니다. (2~{NICKNAME_MAX}자)
          </DialogDescription>
        </DialogHeader>
        <NicknameForm current={user?.nickname ?? null} onClose={close} />
      </DialogContent>
    </Dialog>
  );
}
