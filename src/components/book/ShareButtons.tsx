'use client';

import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { SHARE_IMAGE_SIZE } from '@/lib/share';
import { cn } from '@/lib/utils';
import { Link as LinkIcon, MessageCircle } from 'lucide-react';

interface ShareButtonsProps {
  title: string;
  description?: string;
  /** 공유 썸네일의 경로 */
  imagePath: string;
  /** 공유할 페이지의 경로 */
  path: string;
  className?: string;
}

export function ShareButtons({ title, description, imagePath, path, className }: ShareButtonsProps) {
  // 썸네일을 처음 그릴 때는 몇 초가 걸려 카카오톡이 기다리지 못할 수 있으므로, 공유하려 할 때 미리 만들어 둔다
  const warmImage = () => { new window.Image().src = imagePath; };

  /** notice가 있으면 카톡 공유를 할 수 없어 대신 복사한 것이므로 이유를 함께 보여준다 */
  const copyLink = async (notice?: string) => {
    warmImage();
    // 카카오톡은 미리보기를 주소별로 저장해 두므로, 썸네일의 v 값을 붙여 내용이 바뀌면 주소도 바뀌게 한다
    const url = new URL(path, window.location.origin);
    url.search = new URL(imagePath, window.location.origin).search;
    try {
      await navigator.clipboard.writeText(url.href);
      if (notice) toast.warning(notice, { description: '대신 링크를 복사했습니다. 카카오톡 대화창에 붙여 넣어 주세요.', duration: 10000 });
      else toast.success('링크가 복사되었습니다.');
    } catch {
      toast.error(notice ?? '링크 복사에 실패했습니다.');
    }
  };

  const shareKakao = () => {
    const Kakao = (window as any).Kakao;
    const jsKey = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
    if (!Kakao || !jsKey) {
      copyLink('카카오톡 공유 기능을 불러오지 못했습니다.');
      return;
    }
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    // PC 카카오톡 안에서 열린 화면은 카카오 SDK가 공유를 지원하지 않으며, 오류도 화면에 알리지 않는다
    if (!isMobile && /KAKAOTALK/i.test(navigator.userAgent)) {
      copyLink('카카오톡 안에서 열린 화면에서는 카톡 공유 창을 열 수 없습니다.');
      return;
    }
    try {
      if (!Kakao.isInitialized()) {
        Kakao.init(jsKey);
      }
      warmImage();
      const url = window.location.origin + path;
      Kakao.Share.sendDefault({
        objectType: 'feed',
        content: {
          title,
          description: description || '',
          imageUrl: window.location.origin + imagePath,
          imageWidth: SHARE_IMAGE_SIZE.width,
          imageHeight: SHARE_IMAGE_SIZE.height,
          link: { mobileWebUrl: url, webUrl: url },
        },
        buttons: [
          { title: '자세히 보기', link: { mobileWebUrl: url, webUrl: url } },
        ],
      });
      if (!isMobile) {
        toast.info('카카오톡 공유 창을 열었습니다.', { description: '창이 보이지 않으면 브라우저 창 뒤쪽을 확인해 주세요.' });
      }
    } catch (error) {
      // 팝업이 차단되면 SDK가 예외를 던진다
      console.error(error);
      copyLink('카카오톡 공유 창을 열지 못했습니다. 주소창 오른쪽에서 이 사이트의 팝업을 허용해 주세요.');
    }
  };

  return (
    <div className={cn('grid grid-cols-2 gap-1.5', className)} onPointerEnter={warmImage}>
      <Button size="sm" variant="outline" className="w-full text-slate-600 border-slate-200 hover:bg-slate-50 text-xs" onClick={() => copyLink()}>
        <LinkIcon className="w-3 h-3 mr-1" /> 링크 복사
      </Button>
      <Button size="sm" className="w-full bg-[#FEE500] hover:bg-[#FEE500]/90 text-[#191919] border-none text-xs" onClick={shareKakao}>
        <MessageCircle className="w-3 h-3 mr-1" /> 카톡 공유
      </Button>
    </div>
  );
}
