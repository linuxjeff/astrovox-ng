import { useCallback, useEffect, useState } from 'react';

function getDocumentFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => getDocumentFullscreen());

  useEffect(() => {
    const desktop = typeof window !== 'undefined' ? window.ASTROVOX_DESKTOP : undefined;
    let active = true;

    if (desktop?.isFullscreen) {
      desktop
        .isFullscreen()
        .then((val) => {
          if (active) setIsFullscreen(Boolean(val));
        })
        .catch(() => {});
    }

    const unsubscribeDesktop = desktop?.onFullscreenChange?.((val) => {
      setIsFullscreen(Boolean(val));
    });

    const handleDomChange = () => {
      setIsFullscreen(getDocumentFullscreen());
    };

    document.addEventListener('fullscreenchange', handleDomChange);
    document.addEventListener('webkitfullscreenchange', handleDomChange);

    return () => {
      active = false;
      unsubscribeDesktop?.();
      document.removeEventListener('fullscreenchange', handleDomChange);
      document.removeEventListener('webkitfullscreenchange', handleDomChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const desktop = typeof window !== 'undefined' ? window.ASTROVOX_DESKTOP : undefined;
    if (desktop?.toggleFullscreen) {
      try {
        const next = await desktop.toggleFullscreen();
        setIsFullscreen(Boolean(next));
        return;
      } catch {
        // Fallback to Web Fullscreen API
      }
    }

    if (typeof document === 'undefined') return;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      }
      setIsFullscreen(getDocumentFullscreen());
    } catch {
      // Ignore fullscreen denial in restricted contexts
    }
  }, []);

  return { isFullscreen, toggleFullscreen };
}
