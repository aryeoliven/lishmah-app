/**
 * The letters carved on the stones: heavy square Hebrew built only from straight lines and sharp
 * corners, in the spirit of the classic block letters of the 1920s. Drawn for לשמה, not a font file.
 *
 * Each letter is a width and a few polygons. The top line is 0, the base line is 100, x runs left
 * to right. Polygons of one letter may overlap.
 */
type Polygon = readonly (readonly [number, number])[];

const LETTERS: Record<string, { width: number; shapes: readonly Polygon[] }> = {
  א: {
    width: 84,
    shapes: [
      [[0, 0], [28, 0], [84, 100], [56, 100]],
      [[58, 0], [82, 0], [82, 34], [62, 58], [50, 58], [40, 36], [49, 36], [58, 26]],
      [[0, 100], [0, 64], [22, 40], [40, 40], [45, 63], [35, 63], [24, 74], [24, 100]],
    ],
  },
  ב: {
    width: 74,
    shapes: [[[0, 0], [60, 0], [60, 76], [74, 76], [74, 100], [0, 100], [0, 76], [36, 76], [36, 24], [0, 24]]],
  },
  ו: { width: 30, shapes: [[[0, 0], [30, 0], [30, 100], [6, 100], [6, 24], [0, 24]]] },
  ח: {
    width: 76,
    shapes: [[[0, 0], [76, 0], [76, 100], [52, 100], [52, 24], [24, 24], [24, 100], [0, 100]]],
  },
  י: { width: 30, shapes: [[[0, 0], [30, 0], [30, 54], [6, 54], [6, 24], [0, 24]]] },
  ל: {
    width: 66,
    shapes: [[[0, -32], [24, -32], [24, 0], [66, 0], [66, 40], [40, 100], [12, 100], [42, 34], [42, 24], [0, 24]]],
  },
  מ: {
    width: 86,
    shapes: [
      [[0, 0], [86, 0], [86, 100], [42, 100], [42, 76], [62, 76], [62, 24], [10, 24]],
      [[14, 20], [38, 20], [24, 100], [0, 100]],
    ],
  },
  ן: { width: 30, shapes: [[[0, 0], [30, 0], [30, 130], [6, 130], [6, 24], [0, 24]]] },
  נ: {
    width: 46,
    shapes: [[[8, 0], [46, 0], [46, 100], [0, 100], [0, 76], [22, 76], [22, 24], [8, 24]]],
  },
  ע: {
    width: 78,
    shapes: [
      [[54, 0], [78, 0], [78, 70], [48, 100], [0, 100], [0, 76], [38, 76], [54, 60]],
      [[4, 0], [28, 0], [28, 38], [44, 80], [20, 80], [4, 42]],
    ],
  },
  ר: { width: 68, shapes: [[[0, 0], [68, 0], [68, 100], [44, 100], [44, 24], [0, 24]]] },
  ש: {
    width: 98,
    shapes: [
      [[0, 0], [24, 0], [24, 76], [74, 76], [74, 0], [98, 0], [98, 100], [0, 100]],
      [[37, 0], [61, 0], [61, 38], [22, 80], [22, 50], [37, 32]],
    ],
  },
};

const GAP = 15;

/**
 * The outline of a word, right to left, centered on (x, y), with letters `height` pixels tall.
 * Returns null when a letter was never drawn, so the caller can fall back to a font.
 */
export function carvedWord(text: string, x: number, y: number, height: number): Path2D | null {
  const letters = [...text].map((char) => LETTERS[char]);
  if (letters.length === 0 || letters.some((letter) => !letter)) return null;

  const scale = height / 100;
  const total = letters.reduce((sum, letter) => sum + letter.width, GAP * (letters.length - 1));
  const path = new Path2D();
  let right = x + (total * scale) / 2;
  for (const { width, shapes } of letters) {
    const left = right - width * scale;
    for (const shape of shapes) {
      shape.forEach(([px, py], i) => {
        const point = [left + px * scale, y + (py - 50) * scale] as const;
        if (i === 0) path.moveTo(...point);
        else path.lineTo(...point);
      });
      path.closePath();
    }
    right = left - GAP * scale;
  }
  return path;
}
