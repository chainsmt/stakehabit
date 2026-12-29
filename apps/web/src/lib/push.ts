import { api } from './api';
import { t } from './language';

export type PushState =
  | 'on'
  | 'off'
  /** The person blocked notifications in the browser. */
  | 'blocked'
  /** iPhones allow notifications only for apps on the home screen. */
  | 'needs-install'
  | 'unavailable';

export async function getPushState(): Promise<PushState> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    const isApple = /iPhone|iPad/.test(navigator.userAgent);
    return isApple ? 'needs-install' : 'unavailable';
  }
  if (Notification.permission === 'denied') return 'blocked';
  const { publicKey } = await api.pushKey();
  if (!publicKey) return 'unavailable';
  return (await getSubscription()) ? 'on' : 'off';
}

async function getSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Must be called from a click, because browsers ask for permission. */
export async function turnOnPush(): Promise<void> {
  if ((await Notification.requestPermission()) !== 'granted') {
    throw new Error(t('Your browser did not allow notifications.', 'Tarayıcın bildirimlere izin vermedi.'));
  }
  const { publicKey } = await api.pushKey();
  if (!publicKey) throw new Error(t('Notifications are not available right now.', 'Bildirimler şu anda kullanılamıyor.'));
  await navigator.serviceWorker.register('/sw.js');
  const { pushManager } = await navigator.serviceWorker.ready;
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  try {
    await api.subscribe(subscription.toJSON());
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
}

/** Reminders on this device follow its language. */
export async function updatePushLanguage(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const subscription = await getSubscription();
  if (subscription) await api.subscribe(subscription.toJSON());
}

/** Also runs at sign-out, so the next person gets no messages. */
export async function turnOffPush(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  const subscription = await getSubscription();
  if (!subscription) return;
  await subscription.unsubscribe();
  await api.unsubscribe(subscription.endpoint);
}
