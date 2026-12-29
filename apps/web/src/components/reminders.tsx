'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getPushState,
  turnOffPush,
  turnOnPush,
  type PushState,
} from '@/lib/push';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage } from './field';
import { t } from '@/lib/language';

const getHints = (): Record<PushState, string> => ({
  on: t('This device tells you when a friend joins, when a day is about to end without your target, and who won.', 'Bu cihaz; arkadaşın katıldığında, hedefini tutturmadan gün bitmek üzereyken ve kazanan belli olduğunda haber verir. Bildirimler İngilizce gelir.'),
  off: t('Get a message when a friend joins, when a day is about to end without your target, and who won.', 'Arkadaşın katıldığında, hedefini tutturmadan gün bitmek üzereyken ve kazanan belli olduğunda bildirim al. Bildirimler İngilizce gelir.'),
  blocked:
    t('Notifications are blocked. Allow them for this site in your browser settings.', 'Bildirimler engelli. Tarayıcı ayarlarından bu siteye izin ver.'),
  'needs-install':
    t('On an iPhone, open the Share menu, choose "Add to Home Screen", and turn on reminders in the installed app.', 'iPhone kullanıyorsan Paylaş menüsünü aç, "Ana Ekrana Ekle" seçeneğini seç ve hatırlatmaları kurulan uygulamada aç.'),
  unavailable: t('This browser cannot show notifications.', 'Bu tarayıcı bildirim gösteremiyor.'),
});

/** With `offerOnly`, it disappears unless there is something to turn on. */
export function Reminders({ offerOnly = false }: { offerOnly?: boolean }) {
  const [state, setState] = useState<PushState>();
  const { pending, error, run } = useAction();
  const refresh = useCallback(async () => setState(await getPushState()), []);
  useEffect(() => void run('load', refresh), [refresh, run]);

  if (!state || (offerOnly && state !== 'off' && state !== 'needs-install')) {
    return null;
  }
  const change = (action: () => Promise<void>) =>
    void run('change', async () => {
      await action();
      await refresh();
    });
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{t('Reminders', 'Hatırlatmalar')}</h2>
      <p className="mt-1">{getHints()[state]}</p>
      {(state === 'on' || state === 'off') && (
        <Button
          variant="secondary"
          className="mt-3"
          disabled={pending !== null}
          onClick={() => change(state === 'on' ? turnOffPush : turnOnPush)}
        >
          {state === 'on' ? t('Turn off reminders', 'Hatırlatmaları kapat') : t('Turn on reminders', 'Hatırlatmaları aç')}
        </Button>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </section>
  );
}
