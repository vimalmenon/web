import { useCallback, useEffect, useState } from 'react';

import {
  deletePushSubscription,
  getVapidPublicKey,
  listPushSubscriptions,
  savePushSubscription,
} from '../lib/helios';
import { trackEvent } from '../lib/telemetry';
import type { PushSubscriptionRecord } from '../lib/helios';

export type PushPermissionState = 'unsupported' | 'denied' | 'granted' | 'default' | 'prompt';

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const rawData = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(rawData, (char) => char.charCodeAt(0));
}

function getInitialPermission(): PushPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

async function getCurrentSubscription(): Promise<PushSubscription | null> {
  if (typeof window === 'undefined') return null;
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;

  try {
    const registration = await navigator.serviceWorker.ready;
    if (!registration.pushManager) return null;
    return await registration.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export function usePushNotifications() {
  const [permission, setPermission] = useState<PushPermissionState>(getInitialPermission);
  const [subscribed, setSubscribed] = useState(false);
  const [subscriptions, setSubscriptions] = useState<PushSubscriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [current, saved] = await Promise.all([
        getCurrentSubscription(),
        listPushSubscriptions(),
      ]);
      setSubscribed(current !== null);
      setSubscriptions(saved);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load push subscriptions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const enable = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setError('Push notifications are not supported in this browser/context');
        return;
      }

      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);
      if (nextPermission !== 'granted') return;

      const registration = await navigator.serviceWorker.ready;
      const { public_key: publicKey } = await getVapidPublicKey();
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      const json = subscription.toJSON();

      await savePushSubscription({
        endpoint: json.endpoint!,
        p256dh: json.keys!.p256dh,
        auth: json.keys!.auth,
      });
      void trackEvent('notification_opted_in');
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to enable push notifications');
    } finally {
      setBusy(false);
    }
  }, [refresh]);

  const disable = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const subscription = await getCurrentSubscription();

      if (!subscription) {
        await refresh();
        return;
      }

      await subscription.unsubscribe();
      const record = subscriptions.find((item) => item.endpoint === subscription.endpoint);
      if (record) await deletePushSubscription(record.id);

      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to disable push notifications');
    } finally {
      setBusy(false);
    }
  }, [refresh, subscriptions]);

  const remove = useCallback(
    async (id: string) => {
      setBusy(true);
      setError(null);
      try {
        await deletePushSubscription(id);
        await refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to remove push subscription');
      } finally {
        setBusy(false);
      }
    },
    [refresh]
  );

  return {
    permission,
    subscribed,
    subscriptions,
    loading,
    busy,
    error,
    enable,
    disable,
    remove,
    refresh,
  };
}
