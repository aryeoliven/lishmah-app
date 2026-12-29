import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import {
  fetchShopNotify,
  setShopNotify,
  type ShopNotifyStatus,
} from '../services/shopService';
import { playClick } from '../utils/sound';
import { FormError, Icon, LinkButton } from './ui';

const T = HE.shop.notify;

/** "Only the beginning": the shop is not open yet, and whoever wants gets an email when it is */
export function ShopNotify() {
  // Unknown while loading, and for whoever is not signed in: then nothing can be asked for
  const [status, setStatus] = useState<ShopNotifyStatus | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void fetchShopNotify().then(setStatus);
  }, []);

  const change = async (signedUp: boolean) => {
    if (isSaving || !status) return;
    playClick();
    setIsSaving(true);
    setFailed(false);
    const saved = await setShopNotify(signedUp);
    if (saved) setStatus({ ...status, signedUp });
    setFailed(!saved);
    setIsSaving(false);
  };

  return (
    <section className="mt-4">
      <div className="blue-grain rounded-card px-[18px] pb-4 pt-4">
        <h2 className="text-20 leading-snug">{HE.shop.soonTitle}</h2>
        <p className="mt-1.5 text-16">{HE.shop.soonBody}</p>
        {status && (
          <div role="status">
            {status.signedUp ? (
              <p className="mt-3 flex items-start gap-2 text-16">
                <Icon name="check" size={22} />
                <span>
                  {T.done} <bdi className="break-all">{status.email}</bdi>
                </span>
              </p>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void change(true)}
                className="mt-3.5 flex h-12 w-full items-center justify-center gap-2 rounded-control bg-white px-3 text-16 leading-none text-blue disabled:opacity-45"
              >
                <Icon name="mail" size={22} />
                {T.signUpBtn}
              </button>
            )}
          </div>
        )}
      </div>
      {status?.signedUp && (
        <div className="text-center">
          <LinkButton disabled={isSaving} onClick={() => void change(false)}>
            {T.cancelBtn}
          </LinkButton>
        </div>
      )}
      {failed && <FormError>{T.error}</FormError>}
    </section>
  );
}
