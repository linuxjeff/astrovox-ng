/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface AstrovoxDesktopBridge {
  isDesktop?: boolean;
  platform?: string;
  version?: string;
  isFullscreen?: () => Promise<boolean>;
  toggleFullscreen?: () => Promise<boolean>;
  onFullscreenChange?: (callback: (isFullscreen: boolean) => void) => () => void;
}

interface Window {
  ASTROVOX_DESKTOP?: AstrovoxDesktopBridge;
}
