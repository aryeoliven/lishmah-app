import { HE } from '../i18n/he';
import { playClick } from '../utils/sound';
import { Button, Character, Icon, LinkButton, type IconName } from './ui';

interface ChavuraGuestProps {
  /** Came from a link to a chavura */
  isInvited: boolean;
  onSignUp: (goal: 'join' | 'create') => void;
}

/** The chavura screen without an account: what it is, and one way in */
export function ChavuraGuest({ isInvited, onSignUp }: ChavuraGuestProps) {
  const T = HE.guest.chavura;
  const go = (goal: 'join' | 'create') => () => {
    playClick();
    onSignUp(goal);
  };
  const benefits: [IconName, string][] = [
    ['person-plus', T.invite],
    ['thumbs-up', T.follow],
    ['gem', T.treasure],
  ];

  return (
    <main className="flex flex-1 flex-col px-7 pb-32 pt-2">
      <div className="text-center">
        <Character name="campfire" width={290} className="mx-auto max-w-full" />
        <h1 className="mt-2.5 text-30">{isInvited ? T.invitedTitle : T.title}</h1>
        <p className="mt-3 text-20">{T.body}</p>
      </div>
      <ul className="mt-5">
        {benefits.map(([icon, text]) => (
          <li key={icon} className="flex min-h-[48px] items-center gap-3.5 border-t border-line py-2 text-18">
            <Icon name={icon} />
            {text}
          </li>
        ))}
      </ul>
      <Button className="mt-4 shrink-0" onClick={go(isInvited ? 'join' : 'create')}>
        {isInvited ? T.joinBtn : T.createBtn}
      </Button>
      {!isInvited && (
        <LinkButton className="mt-1 self-center" onClick={go('join')}>
          {T.codeBtn}
        </LinkButton>
      )}
      <p className="mt-1 text-center text-15 text-ink-soft">{T.note}</p>
    </main>
  );
}
