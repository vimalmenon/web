import { useEffect, useRef, useState } from 'react';
import { trackEvent } from '../lib/telemetry';

export function useNetworkStatus(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  const previousOnline = useRef(online);

  useEffect(() => {
    const handleOnline = () => {
      if (!previousOnline.current) {
        previousOnline.current = true;
        setOnline(true);
        void trackEvent('online_restored');
      }
    };

    const handleOffline = () => {
      if (previousOnline.current) {
        previousOnline.current = false;
        setOnline(false);
        void trackEvent('offline_detected');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return online;
}
