import { useEffect, useRef, useState } from 'react';

import { trackEvent } from '../lib/telemetry';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function useInstallPrompt() {
  const promptEvent = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const alreadyInstalled =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as { standalone?: boolean }).standalone === true;

    if (alreadyInstalled) setInstalled(true);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      promptEvent.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
      void trackEvent('install_prompt_shown');
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setCanInstall(false);
      promptEvent.current = null;
      void trackEvent('app_installed');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const promptInstall = async () => {
    const event = promptEvent.current;
    if (!event) return;

    try {
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === 'accepted') setInstalled(true);
    } finally {
      promptEvent.current = null;
      setCanInstall(false);
    }
  };

  const dismiss = () => {
    promptEvent.current = null;
    setCanInstall(false);
  };

  return { canInstall, installed, promptInstall, dismiss };
}
