import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { SHOP_PRIZES, type ShopPrizeId } from '../data/shopPrizes';
import { HE } from '../i18n/he';
import type { OnboardingState, OnboardingVariant } from '../utils/onboarding';
import { useBackGesture } from '../utils/backGesture';
import { getPushSupport, isPushConfigured } from '../utils/push';
import { playClick, playPearlCollect, playShkoyach, playStamp } from '../utils/sound';
import { DEFAULT_TIME } from './ReminderSettings';
import {
  BrandLogo,
  Button,
  CardButton,
  Character,
  Chip,
  Icon,
  IconButton,
  LinkButton,
  ProgressBar,
  Row,
  type CharacterName,
  type IconName,
} from './ui';

type Screen = 'study' | 'chavura' | 'prizes' | 'mountain' | 'commentary' | 'reminder';

const SCREENS: Record<OnboardingVariant, Screen[]> = {
  short: ['mountain', 'commentary', 'reminder'],
  long: ['study', 'chavura', 'prizes', 'commentary', 'reminder'],
};
const PRIZES: ShopPrizeId[] = ['workshop', 'chocolate', 'chumash'];
const HOURS = { morning: '07:30', noon: '13:00', evening: DEFAULT_TIME };

type Answers = Pick<OnboardingState, 'commentary' | 'hour'>;

interface OnboardingProps {
  variant: OnboardingVariant;
  /** From 1. Whoever left in the middle goes on from there. */
  startAt?: number;
  /** A screen was reached, or a question was answered */
  onProgress: (step: number, answers: Answers) => void;
  onFinish: () => void;
  onSignIn: () => void;
}

/** The first thing a new person sees: what there is here, how to study, and when to be reminded */
export function Onboarding({ variant, startAt = 1, onProgress, onFinish, onSignIn }: OnboardingProps) {
  const T = HE.onboarding;
  // Where notifications are not possible there is nothing to ask
  const [screens] = useState(() =>
    SCREENS[variant].filter(
      (name) => name !== 'reminder' || (isPushConfigured && getPushSupport() !== 'unsupported')
    )
  );
  const [index, setIndex] = useState(() => Math.min(startAt, screens.length) - 1);
  const [hour, setHour] = useState<string>(DEFAULT_TIME);
  const screen = screens[index];

  const back = () => {
    playClick();
    setIndex(index - 1);
  };
  useBackGesture(index > 0, back);

  const next = (answers: Answers = {}) => {
    const isLast = index === screens.length - 1;
    if (isLast) playStamp();
    else playClick();
    onProgress(isLast ? index + 1 : index + 2, answers);
    if (isLast) onFinish();
    else setIndex(index + 1);
  };

  // The pictures of the next screens are ready before they are needed
  useEffect(() => {
    const names: CharacterName[] = ['campfire', 'juggler', 'writer', 'scroll', 'torch'];
    for (const name of names) new Image().src = `/illustrations/characters/${name}.webp`;
  }, []);

  const signInLink = index === 0 && (
    <LinkButton
      className="self-center"
      onClick={() => {
        playClick();
        onSignIn();
      }}
    >
      {T.haveAccountBtn}
    </LinkButton>
  );

  return (
    <main className={`study-screen ${screen === 'study' ? 'paper-horizon' : 'paper'}`}>
      {/* The key: every screen begins from its top, and is read anew */}
      <div key={screen} className="no-scrollbar relative flex-1 animate-fade-in overflow-y-auto">
        <div className="pt-safe-3 pb-safe flex min-h-full flex-col px-7">
          <div className="-mx-3.5 flex h-11 shrink-0 items-center">
            {index > 0 && (
              <IconButton name="chevron-right" size={26} label={HE.legal.backBtn} onClick={back} />
            )}
            <ProgressBar
              className={`flex-1 ${index > 0 ? 'pl-3.5' : 'px-3.5'}`}
              value={screens.map((_, i) => (i <= index ? 1 : 0))}
              label={T.progressAria(index + 1, screens.length)}
            />
          </div>

          {screen === 'study' && (
            <>
              <Art name="hiker" width={230} />
              <StudyCard />
              <Message {...T.study} />
              <Button className="mt-6 shrink-0" onClick={() => next()}>
                {T.nextBtn}
              </Button>
              {signInLink}
            </>
          )}

          {screen === 'chavura' && (
            <>
              <Art name="campfire" width={310} />
              <Members />
              <Message title={T.chavura.title} body={T.chavura.body} />
              <Button className="mt-6 shrink-0" onClick={() => next()}>
                {T.nextBtn}
              </Button>
            </>
          )}

          {screen === 'prizes' && (
            <>
              <Art name="juggler" width={190} />
              <Prizes />
              <Message {...T.prizes} />
              <Button className="mt-6 shrink-0" onClick={() => next()}>
                {T.nextBtn}
              </Button>
            </>
          )}

          {screen === 'mountain' && (
            <>
              <div className="mt-2 flex shrink-0 justify-center [@media(max-height:720px)]:hidden">
                <BrandLogo />
              </div>
              <h1 className="mt-4 text-balance text-center text-30">{T.mountain.title}</h1>
              <Mountain />
              <ul className="flex shrink-0 gap-2.5">
                {(
                  [
                    ['book-open', T.mountain.study],
                    ['people', T.mountain.chavura],
                    ['gem', T.mountain.prizes],
                  ] satisfies [IconName, string][]
                ).map(([icon, text]) => (
                  <li key={icon} className="flex flex-1 flex-col items-center gap-2 text-balance text-center text-16">
                    <Icon name={icon} size={26} />
                    {text}
                  </li>
                ))}
              </ul>
              <Button className="mt-5 shrink-0" onClick={() => next()}>
                {T.mountain.startBtn}
              </Button>
              {signInLink}
            </>
          )}

          {screen === 'commentary' && (
            <>
              <Message title={T.commentary.title} body={T.commentary.body} />
              <div className="flex flex-1 flex-col justify-center gap-3.5 py-6">
                {(['rashi', 'onkelos'] as const).map((choice) => (
                  <CardButton
                    key={choice}
                    className="max-h-[220px] flex-1 px-4 shadow-soft"
                    onClick={() => next({ commentary: choice })}
                  >
                    <span className="flex w-[116px] shrink-0 justify-center">
                      <Character
                        name={choice === 'rashi' ? 'writer' : 'scroll'}
                        width={choice === 'rashi' ? 104 : 116}
                      />
                    </span>
                    <span className="flex-1">
                      <span className="block text-30">{T.commentary[choice]}</span>
                      <span className="mt-2 block text-18 text-ink-soft">
                        {T.commentary[`${choice}Body`]}
                      </span>
                    </span>
                  </CardButton>
                ))}
              </div>
              <p className="shrink-0 text-center text-15 text-ink-soft">{T.commentary.note}</p>
            </>
          )}

          {screen === 'reminder' && (
            <>
              <Art name="torch" width={150} />
              <Message title={T.reminder.title} body={T.reminder.body} />
              <p id="onboarding-hour" className="mt-5 shrink-0 text-center text-20">
                {T.reminder.question}
              </p>
              <div role="group" aria-labelledby="onboarding-hour" className="mt-3 flex shrink-0 flex-col gap-2.5">
                {(Object.keys(HOURS) as (keyof typeof HOURS)[]).map((key) => (
                  <Chip
                    key={key}
                    selected={hour === HOURS[key]}
                    className="w-full"
                    onClick={() => {
                      playClick();
                      setHour(HOURS[key]);
                    }}
                  >
                    <span className="flex justify-between">
                      <span>{T.reminder[key]}</span>
                      <span>{HOURS[key]}</span>
                    </span>
                  </Chip>
                ))}
              </div>
              <p className="mt-3 shrink-0 text-center text-15 text-ink-soft">{T.reminder.note}</p>
              <Button className="mt-4 shrink-0" onClick={() => next({ hour })}>
                {T.reminder.agreeBtn}
              </Button>
              <LinkButton className="self-center" onClick={() => next({ hour: null })}>
                {T.reminder.skipBtn}
              </LinkButton>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

/** Takes the height that is left, so on a short phone the drawing shrinks and the button stays */
function Art({ name, width }: { name: CharacterName; width: number }) {
  return (
    <div className="relative my-2 min-h-[88px] flex-1 [@media(max-height:680px)]:min-h-0">
      <Character name={name} width={width} className="absolute inset-0 m-auto h-full max-w-full object-contain" />
    </div>
  );
}

function Message({ title, body }: { title: ReactNode; body: ReactNode }) {
  return (
    <div className="mt-5 shrink-0 text-center">
      <h1 className="text-balance text-30">{title}</h1>
      <p className="mt-3 text-balance text-18">{body}</p>
    </div>
  );
}

/** The mountain between the title and the messages, as large as the height that is left */
function Mountain() {
  return (
    <div className="relative -mx-7 my-2 min-h-[180px] flex-1">
      <img
        src="/illustrations/mountain-crowd.webp"
        alt=""
        className="absolute inset-0 h-full w-full object-contain"
      />
    </div>
  );
}

/** Three friends. A tap on a like gives it. */
function Members() {
  const T = HE.onboarding.chavura;
  const [likes, setLikes] = useState({ first: 0, second: 0 });
  return (
    <ul className="shrink-0 rounded-card bg-white pe-1 ps-3.5 shadow-soft">
      {([['first', 5], ['second', 4], ['me', 0]] as const).map(([key, done], i) => (
        <li
          key={key}
          className={`flex h-14 items-center gap-1 text-18 ${i > 0 ? 'border-t border-line' : ''}`}
        >
          <span className="flex-1">{T.members[key]}</span>
          <ProgressBar className="w-28" value={done / 7} />
          {key === 'me' ? (
            <span className="w-11" />
          ) : (
            <IconButton
              label={T.likeAria(T.members[key])}
              onClick={() => {
                playShkoyach();
                setLikes({ ...likes, [key]: likes[key] + 1 });
              }}
            >
              {/* The key: every tap moves it again */}
              <span key={likes[key]} className={likes[key] ? 'animate-like text-blue' : ''}>
                <Icon name="thumbs-up" size={22} />
              </span>
            </IconButton>
          )}
        </li>
      ))}
    </ul>
  );
}

/** A glimpse of the study: a verse, and what explains it. It grows upwards, over the drawing's place. */
function StudyCard() {
  const T = HE.onboarding.study;
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="shrink-0 rounded-card bg-white px-6 pt-5 shadow-soft">
      <p className="torah-text text-22">{T.cardVerse}</p>
      <Row
        small
        className="mt-3"
        label={T.cardRow}
        aria-expanded={isOpen}
        aria-controls="onboarding-rashi"
        end={<Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />}
        onClick={() => {
          playClick();
          setIsOpen(!isOpen);
        }}
      />
      <div
        id="onboarding-rashi"
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'
        }`}
      >
        <p className="overflow-hidden text-16">
          <span className="block pb-4">{T.cardRashi}</span>
        </p>
      </div>
    </div>
  );
}

/** Where each pearl flies to, in pixels from the middle of the prize */
const FLIGHTS = [[-52, -44], [-24, -78], [8, -92], [36, -70], [56, -36], [0, -52]];

/** A tap sends pearls flying. The prizes themselves open in the shop. */
function Prizes() {
  const [taps, setTaps] = useState<Partial<Record<ShopPrizeId, number>>>({});
  return (
    <ul className="flex shrink-0 gap-2.5">
      {SHOP_PRIZES.filter((prize) => PRIZES.includes(prize.id)).map((prize) => (
        <li key={prize.id} className="relative flex-1">
          <CardButton
            className="justify-center shadow-soft"
            aria-label={`${HE.shop.prizes[prize.id].name}, ${HE.shop.priceAria(prize.price)}`}
            onClick={() => {
              playPearlCollect(0);
              setTaps({ ...taps, [prize.id]: (taps[prize.id] ?? 0) + 1 });
            }}
          >
            <span className="flex w-full flex-col items-center gap-2">
              <img src={prize.image} alt="" className="h-[72px] w-full object-contain" />
              <span className="flex items-center gap-1.5 text-18 leading-none">
                <Icon name="gem" size={20} />
                {prize.price}
              </span>
            </span>
          </CardButton>
          {taps[prize.id] && (
            <span
              key={taps[prize.id]}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
            >
              {FLIGHTS.map(([x, y], i) => (
                <span
                  key={i}
                  className="absolute animate-gem-fly"
                  style={{ '--fly-x': `${x}px`, '--fly-y': `${y}px` } as CSSProperties}
                >
                  <Icon name="gem" size={i % 2 ? 22 : 18} className={i % 3 ? 'text-blue' : 'text-ink'} />
                </span>
              ))}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
