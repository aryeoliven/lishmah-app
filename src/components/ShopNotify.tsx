import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import {
  fetchShopNotify,
  setShopNotify,
  type ShopNotifyStatus,
} from '../services/shopService';
import { playClick } from '../utils/sound';
import { Button, LinkButton } from './ui';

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
      {/* Wider than the page, and low, so the prizes are seen going on behind it */}
      <div className="blue-grain -mx-3 rounded-card py-3 pe-3 ps-[18px] shadow-soft">
        <div className="flex items-center justify-between gap-3" role="status">
          <div className="min-w-0">
            <h2 className="text-18 leading-snug">{HE.shop.soonTitle}</h2>
            <p className="text-15">
              {status?.signedUp ? (
                <>
                  {T.done} <bdi className="break-all">{status.email}</bdi>
                </>
              ) : (
                HE.shop.soonBody
              )}
            </p>
          </div>
          {status?.signedUp ? (
            <LinkButton tone="onBlue" disabled={isSaving} onClick={() => void change(false)}>
              {T.cancelBtn}
            </LinkButton>
          ) : (
            (status || onSignUp) && (
              <div className="shrink-0">
                <Button
                  variant="white"
                  icon="mail"
                  disabled={isSaving}
                  onClick={() => {
                    if (status) return void change(true);
                    playClick();
                    onSignUp?.();
                  }}
                >
                  {T.signUpBtn}
                </Button>
              </div>
            )
          )}
        </div>
        {failed && (
          <p role="alert" className="mt-1.5 text-15">
            {T.error}
          </p>
        )}
      </div>
    </section>
  );
}
