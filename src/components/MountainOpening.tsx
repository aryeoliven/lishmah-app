import { Fragment, useEffect, useRef, useState } from 'react';
import { PICTURE_HEIGHT } from '../mountain/framing';
import { OPENING_LAYERS, playOpening, type Opening, type OpeningPlayer } from '../mountain/opening';

interface MountainOpeningProps {
  /** CSS length of one unit of the scene */
  unit: string;
  /** Without it, only the picture of the mountain: when 3D is not available */
  play?: Opening;
  /** The 3D scene is ready underneath */
  isReady?: boolean;
  /** The tablets are in place and the scene can take over. Keep it stable between renders. */
  onLanded?: () => void;
}

/** The flat mountain over the 3D scene: the opening of the path screen. See `mountain/opening.ts`. */
export function MountainOpening({ unit, play, isReady = false, onLanded }: MountainOpeningProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [player, setPlayer] = useState<OpeningPlayer | 'calm' | null>(null);
  const isShown = player !== null;

  // It begins only when all the layers are here, so nothing pops in late
  useEffect(() => {
    let left = false;
    let current: OpeningPlayer | null = null;
    const images = [...(frameRef.current?.querySelectorAll('img') ?? [])];
    void Promise.all(images.map((image) => image.decode()))
      .catch(() => undefined)
      .then(() => {
        if (left || !frameRef.current) return;
        if (!play || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          setPlayer('calm');
          return;
        }
        current = playOpening(frameRef.current, play);
        setPlayer(current);
      });
    return () => {
      left = true;
      current?.stop();
    };
  }, [play]);

  useEffect(() => {
    if (!isReady || !onLanded) return;
    if (player === null || player === 'calm') {
      // The scene came before the pictures, or nothing should move
      if (player === 'calm' || play === 'short') onLanded();
      return;
    }
    let left = false;
    player.land().then(
      () => {
        if (!left) onLanded();
      },
      () => undefined
    );
    return () => {
      left = true;
    };
  }, [isReady, player, play, onLanded]);

  return (
    <div
      ref={frameRef}
      // A tap brings everyone to their place, and the scene follows as soon as it is ready
      onPointerDown={() => {
        if (player && player !== 'calm') player.skip();
      }}
      className={`absolute ${isShown ? '' : 'invisible'}`}
      style={{
        height: `calc(${unit} * ${PICTURE_HEIGHT})`,
        width: `calc(${unit} * ${PICTURE_HEIGHT * 0.51})`,
        left: '50%',
        top: '50%',
        translate: '-50% -50%',
        transformOrigin: '50% 60%',
      }}
    >
      {OPENING_LAYERS.map(({ name, src, box }) => (
        <Fragment key={src}>
          {name === 'tablets' && (
            // The light behind the tablets
            <div
              data-layer="light"
              className="pointer-events-none absolute opacity-0"
              style={{
                left: '20%',
                top: '14%',
                width: '60%',
                height: '30%',
                background: 'radial-gradient(closest-side, var(--color-white), transparent)',
              }}
            />
          )}
          <img
            data-layer={name}
            src={src}
            alt=""
            draggable={false}
            className="pointer-events-none absolute max-w-none"
            style={box}
          />
        </Fragment>
      ))}
    </div>
  );
}
