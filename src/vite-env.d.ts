/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface AstrovoxDesktopBridge {
  isDesktop?: boolean;
  platform?: string;
  version?: string;
}

interface Window {
  ASTROVOX_DESKTOP?: AstrovoxDesktopBridge;
}
