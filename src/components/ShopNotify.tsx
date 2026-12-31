import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import {
  fetchShopNotify,
  setShopNotify,
  type ShopNotifyStatus,
} from '../services/shopService';
import { playClick } from '../utils/sound';
import { Button, Icon, LinkButton } from './ui';

const T = HE.shop.notify;

/**
 * The shop is not open yet, and whoever wants gets an email when it is.
 * Always in view, right above the bottom menu, so nobody thinks the shop is already open.
 * On a very low screen (a phone on its side) it stays at the end of the page.
 */
export function ShopNotify({ onSignUp }: { onSignUp?: () => void }) {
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
    <section
      className="z-[45] pt-4 [@media(min-height:600px)]:sticky"
      style={{
        bottom: 'calc(72px + var(--safe-bottom))',
        marginBottom: 'calc(72px + var(--safe-bottom))',
      }}
    >
      <div className="blue-grain rounded-card px-[18px] py-3.5 shadow-soft">
        <h2 className="text-20 leading-snug">{HE.shop.soonTitle}</h2>
        {!status?.signedUp && <p className="mt-1.5 text-16">{HE.shop.soonBody}</p>}
        {status && (
          <div role="status">
            {status.signedUp ? (
              <p className="mt-1.5 flex items-start gap-2 text-16">
                <Icon name="check" size={22} />
                <span>
                  {T.done} <bdi className="break-all">{status.email}</bdi>
                </span>
              </p>
            ) : (
              <Button
                variant="white"
                icon="mail"
                className="mt-3"
                disabled={isSaving}
                onClick={() => void change(true)}
              >
                {T.signUpBtn}
              </Button>
            )}
          </div>
        )}
        {!status && onSignUp && (
          <Button
            variant="white"
            icon="mail"
            className="mt-3"
            onClick={() => {
              playClick();
              onSignUp();
            }}
          >
            {T.signUpBtn}
          </Button>
        )}
        {status?.signedUp && (
          <LinkButton
            tone="onBlue"
            disabled={isSaving}
            onClick={() => void change(false)}
            className="-ms-2"
          >
            {T.cancelBtn}
          </LinkButton>
        )}
        {failed && (
          <p role="alert" className="mt-2 text-16">
            {T.error}
          </p>
        )}
      </div>
    </section>
  );
}
