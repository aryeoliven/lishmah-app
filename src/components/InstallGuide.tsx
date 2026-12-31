import { HE } from '../i18n/he';
import { isIosDevice } from '../utils/pwaInstall';
import { ReminderSteps } from './ReminderSteps';
import { Icon, Kicker, Modal } from './ui';

/** How to add the app to the home screen by hand, from the browser's own menu */
export function InstallGuide({
  isGuest,
  onClose,
}: {
  /** Without an account nothing moves to the new app on an iPhone, so it says to sign in first */
  isGuest: boolean;
  onClose: () => void;
}) {
  const T = HE.install;
  const hint = (text: string) => <span className="mt-1 block text-15 text-ink-soft">{text}</span>;

  return (
    <Modal onClose={onClose} label={T.guideTitle}>
      <Kicker as="p">{T.guideKicker}</Kicker>
      <h2 className="mt-4 text-30">{T.guideTitle}</h2>
      <ReminderSteps
        className="mt-5"
        steps={
          isIosDevice()
            ? [
                <>
                  {T.iosShare}
                  <Icon name="share" className="ms-2 inline align-text-bottom" />
                  {hint(T.iosShareHint)}
                </>,
                T.add,
                <>
                  {T.open}
                  {hint(isGuest ? T.iosGuestHint : T.iosOpenHint)}
                </>,
              ]
            : [
                <>
                  {T.androidMenu}
                  {hint(T.androidMenuHint)}
                </>,
                <>
                  {T.add}
                  {hint(T.androidAddHint)}
                </>,
                T.open,
              ]
        }
      />
    </Modal>
  );
}
