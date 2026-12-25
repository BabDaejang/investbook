'use client';

import { LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { startLogin } from '@/hooks/useMe';

export function LoginButton({ className, label = '구글 로그인' }: { className?: string; label?: string }) {
  return (
    <Button variant="outline" onClick={startLogin} className={className}>
      <LogIn className="h-4 w-4 mr-1.5" />
      {label}
    </Button>
  );
}
