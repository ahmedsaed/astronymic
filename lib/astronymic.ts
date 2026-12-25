export const LIMIT = 32;

export type Letter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L' | 'M' | 'N' | 'O' | 'P' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'V' | 'W' | 'X' | 'Y' | 'Z';
export type Symbol = Letter | ' ';
type Shape = 'straight' | 'triangle-up' | 'triangle-down' | 'trapezoid' | 'dip' | 'double' | 'slashes';
export type Point = readonly [x: number, y: number];

type Glyph = {
  readonly letter: Letter;
  readonly shape: Shape;
  readonly marks: readonly Point[];
  readonly description: string;
  readonly provisional?: true;
};

// Coordinates are fractions of the span: negative y is above the stroke.
const upper = (x: number): Point => [x, -0.12];
const lower = (x: number): Point => [x, 0.12];
const L = 0.28;
const C = 0.5;
const R = 0.72;
const line = (letter: Letter, marks: readonly Point[], description: string): Glyph => ({ letter, shape: 'straight', marks, description });

export const ALPHABET: readonly Glyph[] = [
  line('A', [], 'Plain line'),
  { letter: 'B', shape: 'triangle-up', marks: [], description: 'Upward triangle' },
  { letter: 'C', shape: 'triangle-down', marks: [], description: 'Downward triangle' },
  line('D', [upper(.23), lower(.41), upper(.59), lower(.77)], 'Four marks alternating above and below'),
  line('E', [upper(C)], 'One mark centered above'),
  line('F', [lower(L), upper(C), upper(R)], 'Two marks above center and right; one below left'),
  line('G', [lower(L), lower(C), lower(R)], 'Three marks below'),
  { letter: 'H', shape: 'trapezoid', marks: [], description: 'Flat-topped trapezoid above the line' },
  line('I', [lower(C)], 'One mark centered below a straight line'),
  { letter: 'J', shape: 'dip', marks: [[C, .21]], provisional: true, description: 'Dipped line with one mark below (provisional)' },
  line('K', [upper(L), upper(R), lower(R)], 'Two marks above; one below right'),
  line('L', [lower(L), upper(R), lower(R)], 'One mark above right; two below'),
  line('M', [upper(L), lower(C), upper(R)], 'Two marks above; one centered below'),
  line('N', [lower(L), upper(C), lower(R)], 'One mark centered above; two below'),
  line('O', [upper(L), upper(R)], 'Two marks above'),
  { letter: 'P', shape: 'triangle-up', marks: [[C, -.13]], description: 'Upward triangle with an interior mark' },
  { letter: 'Q', shape: 'triangle-down', marks: [[C, .13]], description: 'Downward triangle with an interior mark' },
  line('R', [upper(C), lower(C)], 'One centered mark on each side'),
  line('S', [upper(L), lower(C), lower(R)], 'One mark above left; two below center and right'),
  line('T', [upper(L), lower(R)], 'One mark above left; one below right'),
  line('U', [lower(L), lower(R)], 'Two marks below'),
  { letter: 'V', shape: 'double', marks: [], description: 'Two parallel lines' },
  { letter: 'W', shape: 'slashes', marks: [], description: 'Line with two short diagonal crossing strokes' },
  line('X', [lower(.22), upper(.36), lower(.5), upper(.64), lower(.78)], 'Five alternating marks, beginning and ending below'),
  line('Y', [upper(L), lower(L), lower(R)], 'One mark above left; two below'),
  line('Z', [upper(L), upper(C), upper(R)], 'Three marks above'),
];

export const GLYPHS = Object.fromEntries(ALPHABET.map(glyph => [glyph.letter, glyph])) as Readonly<Record<Letter, Glyph>>;

export function encode(text: string): { symbols: Symbol[]; omitted: string[]; truncated: boolean } {
  const symbols: Symbol[] = [];
  const omitted = new Set<string>();
  let letters = 0;
  let pendingSpace = false;
  let truncated = false;
  for (const char of text) {
    if (/\s/u.test(char)) {
      pendingSpace = letters > 0;
    } else if (/^[a-zA-Z]$/.test(char)) {
      if (letters === LIMIT) {
        truncated = true;
        continue;
      }
      if (pendingSpace) symbols.push(' ');
      symbols.push(char.toUpperCase() as Letter);
      pendingSpace = false;
      letters++;
    } else {
      omitted.add(char);
    }
  }
  return { symbols, omitted: Array.from(omitted), truncated };
}

export function decode(symbols: readonly Symbol[]): string {
  return symbols.join('').trim();
}
