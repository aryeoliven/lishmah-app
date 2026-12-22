import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ThumbsUp } from 'lucide-react';
import { HE } from '../i18n/he';
import { playShkoyach, playVictory } from '../utils/sound';

/** Taps closer together than this count as one streak */
const COMBO_WINDOW_MS = 2500;
const PARTY_EVERY = 5;
const PARTY_MS = 2600;
const FLIGHT_MS = 720;
const RAIN_COUNT = 16;
const CRUMB_ANGLES = [-160, -125, -90, -55, -20];

interface Throw {
  id: number;
  from: { x: number; y: number };
  avatar: HTMLElement;
  combo: number;
}

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A thumb that somersaults from the button and bonks the friend's avatar. */
function FlyingThumb({ item, onDone }: { item: Throw; onDone: () => void }) {
  const thumbRef = useRef<HTMLSpanElement>(null);
  const crumbsRef = useRef<HTMLSpanElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const box = item.avatar.getBoundingClientRect();
  const to = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  const dx = to.x - item.from.x;
  const dy = to.y - item.from.y;
  // The longer the streak, the sillier the thumb
  const size = 1 + Math.min(item.combo, PARTY_EVERY) * 0.28;

  useLayoutEffect(() => {
    const thumb = thumbRef.current;
    if (!thumb) return;
    const at = (x: number, y: number, turn: number, scale: number) =>
      `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${scale})`;
    const lift = -70 - Math.min(item.combo, PARTY_EVERY) * 8;

    const flight = thumb.animate(
      [
        { transform: at(0, 0, 0, 0.7), easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        {
          transform: at(dx * 0.5, dy + lift, -400, size * 1.35),
          offset: 0.55,
          easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)',
        },
        { transform: at(dx, dy, -720, size) },
      ],
      { duration: FLIGHT_MS, fill: 'forwards' }
    );

    let cancelled = false;
    flight.onfinish = () => {
      if (cancelled) return;
      item.avatar.animate(
        [
          { transform: 'none' },
          { transform: 'translateX(7px) scale(1.25, 0.72)', offset: 0.12 },
          { transform: 'translateX(-4px) rotate(-16deg) scale(0.86, 1.2)', offset: 0.34 },
          { transform: 'rotate(13deg) scale(1.08, 0.94)', offset: 0.56 },
          { transform: 'rotate(-7deg)', offset: 0.78 },
          { transform: 'none' },
        ],
        { duration: 620, easing: 'ease-out' }
      );
      const fall = thumb.animate(
        [
          { transform: at(dx, dy, -720, size), opacity: 1 },
          { transform: at(dx - 16, dy - 26, -760, size * 0.8), opacity: 1, offset: 0.35 },
          { transform: at(dx - 30, dy + 60, -900, size * 0.5), opacity: 0 },
        ],
        { duration: 520, easing: 'ease-in', fill: 'forwards' }
      );
      Array.from(crumbsRef.current?.children ?? []).forEach((crumb, idx) => {
        const angle = (CRUMB_ANGLES[idx] * Math.PI) / 180;
        const x = Math.cos(angle) * 38;
        const y = Math.sin(angle) * 38;
        crumb.animate(
          [
            { transform: 'scale(0.4)', opacity: 1 },
            { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1, offset: 0.6 },
            { transform: `translate(${x * 1.2}px, ${y + 22}px) scale(0.5)`, opacity: 0 },
          ],
          { duration: 520, easing: 'ease-out' }
        );
      });
      fall.onfinish = () => {
        if (!cancelled) onDoneRef.current();
      };
    };

    return () => {
      cancelled = true;
      flight.cancel();
    };
    // Each throw is animated once, from where things stood when it was tapped
  }, []);

  return (
    <>
      <span
        ref={thumbRef}
        style={{ left: item.from.x - 13, top: item.from.y - 13 }}
        className="fixed"
      >
        <ThumbsUp
          className="w-[26px] h-[26px] text-kviyus-fg fill-kviyus-today"
          strokeWidth={1.75}
        />
      </span>
      <span ref={crumbsRef} style={{ left: to.x - 4, top: to.y - 4 }} className="fixed">
        {CRUMB_ANGLES.map((angle, idx) => (
          <span
            key={angle}
            className={`absolute w-2 h-2 rounded-full opacity-0 ${
              ['bg-kviyus-today', 'bg-kviyus-success', 'bg-kviyus-coral'][idx % 3]
            }`}
          />
        ))}
      </span>
    </>
  );
}

/** Every fifth shkoyach in a row: a proud cloud and a rain of thumbs. */
function ShkoyachParty() {
  const reduced = prefersReducedMotion();
  return (
    <>
      {!reduced &&
        Array.from({ length: RAIN_COUNT }, (_, idx) => (
          <span
            key={idx}
            style={{
              left: `${(idx * 37 + 6) % 96}%`,
              animationDelay: `${(idx * 83) % 700}ms`,
            }}
            className="fixed -top-10 animate-shkoyach-rain"
          >
            <ThumbsUp
              className={`text-kviyus-fg ${
                ['fill-kviyus-today', 'fill-kviyus-success-soft', 'fill-kviyus-coral'][
                  idx % 3
                ]
              } ${idx % 2 ? 'w-6 h-6' : 'w-8 h-8'}`}
              strokeWidth={1.75}
            />
          </span>
        ))}
      <div className="fixed inset-x-0 top-[26%] flex justify-center px-6">
        <div
          className={`flex flex-col items-center ${
            reduced ? '' : 'animate-shkoyach-party'
          }`}
        >
          <p className="rounded-2xl bg-kviyus-surface px-5 py-3 text-center text-[1.0625rem] font-medium text-kviyus-fg shadow-soft-card">
            {HE.chavura.shkoyachPartyLine}
          </p>
          <img
            src="/illustrations/cloud-success.png"
            alt=""
            className="w-40 h-40 object-contain"
          />
        </div>
      </div>
    </>
  );
}

interface ShkoyachButtonProps {
  memberName: string;
  /** Called on every tap. There is no limit. */
  onSend: () => void;
}

export function ShkoyachButton({ memberName, onSend }: ShkoyachButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const nextIdRef = useRef(0);
  const comboRef = useRef({ count: 0, at: 0 });
  const comboTimerRef = useRef<number | null>(null);
  const partyTimerRef = useRef<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [throws, setThrows] = useState<Throw[]>([]);
  const [party, setParty] = useState(0);

  useEffect(
    () => () => {
      if (comboTimerRef.current !== null) window.clearTimeout(comboTimerRef.current);
      if (partyTimerRef.current !== null) window.clearTimeout(partyTimerRef.current);
    },
    []
  );

  const handleTap = () => {
    onSend();

    const now = Date.now();
    const previous = comboRef.current;
    const count = now - previous.at < COMBO_WINDOW_MS ? previous.count + 1 : 1;
    comboRef.current = { count, at: now };
    setCombo(count);
    if (comboTimerRef.current !== null) window.clearTimeout(comboTimerRef.current);
    comboTimerRef.current = window.setTimeout(() => setCombo(0), COMBO_WINDOW_MS);

    if (count % PARTY_EVERY === 0) {
      playVictory();
      setParty((prev) => prev + 1);
      if (partyTimerRef.current !== null) window.clearTimeout(partyTimerRef.current);
      partyTimerRef.current = window.setTimeout(() => setParty(0), PARTY_MS);
    } else {
      playShkoyach();
    }

    const button = buttonRef.current;
    const avatar = button
      ?.closest('[data-member-card]')
      ?.querySelector<HTMLElement>('[data-member-avatar]');
    if (!button || !avatar || prefersReducedMotion()) return;
    const box = button.getBoundingClientRect();
    const id = nextIdRef.current++;
    setThrows((prev) => [
      ...prev,
      {
        id,
        from: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
        avatar,
        combo: count,
      },
    ]);
  };

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleTap}
        aria-label={HE.chavura.sendShkoyachAria(memberName)}
        className="kviyus-shkoyach-btn h-11 px-3 min-[360px]:px-3.5 inline-flex items-center justify-center gap-1.5 min-[360px]:gap-2 text-[1.0625rem] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-kviyus-fg"
      >
        <ThumbsUp aria-hidden="true" className="w-5 h-5 shrink-0" strokeWidth={1.75} />
        <span>{HE.chavura.encourageBtn}</span>
      </button>

      {combo > 1 && (
        <span
          key={combo}
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 -end-2 min-w-[28px] h-7 px-1.5 rounded-full bg-kviyus-today text-kviyus-fg text-sm font-medium tabular-nums inline-flex items-center justify-center animate-stamp-pop"
        >
          {HE.chavura.shkoyachCount(combo)}
        </span>
      )}

      {(throws.length > 0 || party > 0) &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 overflow-hidden font-ui"
          >
            {throws.map((item) => (
              <FlyingThumb
                key={item.id}
                item={item}
                onDone={() =>
                  setThrows((prev) => prev.filter((t) => t.id !== item.id))
                }
              />
            ))}
            {party > 0 && <ShkoyachParty key={`party-${party}`} />}
          </div>,
          document.body
        )}
    </div>
  );
}
