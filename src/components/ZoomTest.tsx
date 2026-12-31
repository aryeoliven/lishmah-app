import { useEffect, useState } from 'react';
import { Chip } from './ui';

/**
 * TEST ONLY, not for main: compares what stays around the mountain while it is zoomed.
 * The texts are here and not in he.ts, because this file goes away with the test.
 */
const VERSIONS = [
  { key: '', name: 'כמו היום' },
  { key: 'all', name: 'הכול נשאר' },
  { key: 'bars', name: 'רק למעלה ולמטה' },
];

/** Kept while moving between the tabs */
let chosen = 1;

export function ZoomTest() {
  const [index, setIndex] = useState(chosen);

  useEffect(() => {
    chosen = index;
    const { dataset } = document.documentElement;
    if (VERSIONS[index].key) dataset.zoomTest = VERSIONS[index].key;
    else delete dataset.zoomTest;
  }, [index]);

  return (
    <>
      <div aria-hidden="true" className="paper zoom-paper pointer-events-none absolute inset-0 z-10" />
      <Chip
        selected
        tone="ink"
        className="absolute left-3 z-30"
        style={{ top: 'calc(13.74% + 66px + var(--safe-top))' }}
        onClick={() => setIndex((index + 1) % VERSIONS.length)}
      >
        {index + 1}. {VERSIONS[index].name}
      </Chip>
    </>
  );
}
