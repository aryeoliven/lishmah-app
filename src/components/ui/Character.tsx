/**
 * The two stone tablets, one illustration for each situation. What each one is for, and
 * how to draw another, is in docs/design.md.
 */
export const CHARACTERS = {
  pair: [720, 563],
  therapy: [650, 720],
  thanks: [695, 720],
  hiker: [720, 670],
  campfire: [720, 339],
  sad: [546, 720],
  scroll: [720, 682],
  chest: [720, 398],
  idea: [416, 720],
  'thumbs-up': [633, 720],
  writer: [558, 720],
  juggler: [589, 720],
  gem: [467, 720],
  torch: [500, 720],
  shop: [720, 658],
  oops: [552, 720],
} as const;

export type CharacterName = keyof typeof CHARACTERS;

export const characterSrc = (name: CharacterName) => `/illustrations/characters/${name}.webp`;

interface CharacterProps {
  name: CharacterName;
  /** Width on screen; the height follows the drawing */
  width: number;
  className?: string;
}

export function Character({ name, width, className = '' }: CharacterProps) {
  const [w, h] = CHARACTERS[name];
  return (
    <img
      src={characterSrc(name)}
      alt=""
      width={width}
      height={Math.round((width * h) / w)}
      draggable={false}
      className={`block select-none ${className}`}
    />
  );
}
