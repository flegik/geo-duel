import registry from '../data/flags/registry.json';
import paints from '../data/flags/color-the-flag.json';
import {colorDistance, colorScore, isHexColor, type HexColor} from './colorScoring';

const palette: HexColor[] = [
  '#9B48C4', '#E58927', '#DA588C', '#10BFAF', '#709433', '#293970',
  '#FFC867', '#5B376E', '#347ABE', '#923939', '#B4DBAB', '#857B7A',
];

export const minColorFlags = 5;
export const maxColorFlags = 20;
export const validColorLength = (n: number) => Number.isInteger(n) && n >= minColorFlags && n <= maxColorFlags;

export const colorFlags = paints.map(paint => {
  const flag = registry.find(entry => entry.iso === paint.id);
  if (!flag || !isHexColor(paint.reference)) throw Error('Invalid Color the Flag entry: ' + paint.id);
  const reference = paint.reference;
  return {...paint, reference, name: flag.name, asset: flag.svg, sha256: flag.sha256,
    ratio: flag.aspectRatio, starts: palette.filter(hex => colorDistance(hex, reference) >= 30)};
});

const flagsById = new Map(colorFlags.map(flag => [flag.id, flag]));
export type ColorFlag = typeof colorFlags[number];
export type ColorPuzzle = {id: string; start: HexColor};
export type ColorFeedback = {guess: HexColor; reference: HexColor; points: number};
export type ColorTurn = ColorPuzzle & {answers: (ColorFeedback & {playerId: string})[]};
export type ColorPlayerResult = {id: string; nickname: string; total: number; average: number};
export type ColorDuelResult = {players: ColorPlayerResult[]; turns: ColorTurn[]};
export type ColorDuel = {count: number; puzzle?: ColorPuzzle; feedback?: ColorFeedback; result?: ColorDuelResult};

export function getColorFlag(id: string) {
  const flag = flagsById.get(id);
  if (!flag) throw Error('Unknown Color the Flag entry: ' + id);
  return flag;
}

function shuffle<T>(items: readonly T[], random: () => number) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function drawColorFlags(count: number, random = Math.random, previous: readonly ColorPuzzle[] = []): ColorPuzzle[] {
  if (!validColorLength(count)) throw Error('Choose between 5 and 20 flags');
  const excluded = new Set(previous.map(flag => flag.id));
  const byRegion = new Map<string, ColorFlag[]>();
  for (const flag of shuffle(colorFlags, random)) {
    if (excluded.has(flag.id)) continue;
    const pool = byRegion.get(flag.region) ?? [];
    pool.push(flag);
    byRegion.set(flag.region, pool);
  }
  const picked: ColorPuzzle[] = [];
  while (picked.length < count) {
    for (const pool of shuffle([...byRegion.values()], random)) {
      const flag = pool.pop();
      if (flag) picked.push({id: flag.id, start: flag.starts[Math.floor(random() * flag.starts.length)]});
      if (picked.length === count) break;
    }
  }
  return picked;
}

export function colorFeedback(puzzle: ColorPuzzle, guess: HexColor): ColorFeedback {
  const reference = getColorFlag(puzzle.id).reference;
  return {guess, reference, points: colorScore(guess, reference)};
}

export function colorTotals(points: number[]) {
  // Sum integer hundredths so duel ties and the solo normalization agree.
  const sum = points.reduce((total, point) => total + Math.round(point * 100), 0);
  return {average: sum / (100 * points.length), total: sum / (20 * points.length)};
}

export const colorSoloKey = 'geoduel-color-flag-solo-v1';
export type ColorSolo = {puzzles: ColorPuzzle[]; guesses: HexColor[]; cursor: number; draft?: HexColor};

export function newColorSolo(count: number, previous?: ColorSolo): ColorSolo {
  return {puzzles: drawColorFlags(count, Math.random, previous?.puzzles), guesses: [], cursor: 0};
}

export function loadColorSolo(storage: Pick<Storage, 'getItem'>): ColorSolo | null {
  try {
    const data = JSON.parse(storage.getItem(colorSoloKey) ?? 'null') as ColorSolo | null;
    if (!data || !Array.isArray(data.puzzles) || !validColorLength(data.puzzles.length)
      || data.puzzles.some(p => !p || !flagsById.has(p.id) || !isHexColor(p.start))
      || new Set(data.puzzles.map(p => p.id)).size !== data.puzzles.length
      || !Number.isInteger(data.cursor) || data.cursor < 0 || data.cursor > data.puzzles.length
      || !Array.isArray(data.guesses) || !data.guesses.every(isHexColor)
      || data.guesses.length > data.puzzles.length
      || (data.guesses.length !== data.cursor && data.guesses.length !== data.cursor + 1)
      || (data.draft !== undefined && !isHexColor(data.draft))) return null;
    return data;
  } catch {
    return null;
  }
}

export function submitColorSolo(game: ColorSolo, guess: HexColor): ColorSolo {
  if (game.cursor === game.puzzles.length || game.guesses.length !== game.cursor) return game;
  return {...game, guesses: [...game.guesses, guess], draft: undefined};
}

export function nextColorSolo(game: ColorSolo): ColorSolo {
  return game.guesses.length === game.cursor + 1 ? {...game, cursor: game.cursor + 1, draft: undefined} : game;
}
