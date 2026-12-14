import { SIZE } from './game';

const cellCount = SIZE * SIZE;
// The fixed board looks like the rim of a stamp. Reserve it for the named challenge.
const stampMask = 0b0110100110010110;
const auditMask = (1 << cellCount) - 1;
const singleRowMask = 0x00f0; // Only the second row is lit.
const busyMask = 0x2184; // Four tasks, but the two-move solution adds tasks first.
const masks = Array.from({ length: cellCount }, (_, origin) => {
  let mask = 0;
  for (let i = 0; i < cellCount; i++) {
    if (Math.abs(Math.floor(i / SIZE) - Math.floor(origin / SIZE)) === Math.abs(i % SIZE - origin % SIZE)) mask |= 1 << i;
  }
  return mask;
});
const encode = (board: boolean[]) => board.reduce((mask, on, i) => on ? mask | (1 << i) : mask, 0);
const decode = (mask: number) => masks.map((_, i) => Boolean(mask & (1 << i)));

function buildSolutions() {
  const result = new Map<number, number[]>([[0, []]]);
  // Map iteration visits appended states in order, giving a breadth-first search.
  // A flip is its own inverse, so a path from empty also solves the scrambled board.
  result.forEach((path, board) => {
    masks.forEach((mask, i) => {
      const next = board ^ mask;
      if (!result.has(next)) result.set(next, [...path, i]);
    });
  });
  return result;
}
let solutions: ReturnType<typeof buildSolutions> | undefined;
const table = () => solutions ??= buildSolutions();
export const diagonalRules = {
  toggle(board: boolean[], index: number): boolean[] {
    const mask = masks[index];
    return mask === undefined ? board : board.map((on, i) => (mask & (1 << i)) ? !on : on);
  },
  solve(board: boolean[]): number[] | null {
    if (board.length !== cellCount) return null;
    return table().get(encode(board))?.slice() ?? null;
  },
};

export const stampBoard = () => decode(stampMask);
export const isStampBoard = (board: boolean[]) => encode(board) === stampMask;
export const auditBoard = () => decode(auditMask);
export const isAuditBoard = (board: boolean[]) => encode(board) === auditMask;

export const singleRowBoard = () => decode(singleRowMask);
export const isSingleRowBoard = (board: boolean[]) => encode(board) === singleRowMask;
export const busyBoard = () => decode(busyMask);
export const isBusyBoard = (board: boolean[]) => encode(board) === busyMask;

export function diagonalBoard(previous: boolean[] | null, challenging: boolean, random = Math.random): boolean[] {
  const previousMask = previous ? encode(previous) : -1;
  const floor = challenging ? 5 : 3;
  const eligible: number[] = [];
  table().forEach((path, mask) => {
    if (mask !== previousMask && mask !== stampMask && mask !== auditMask && mask !== singleRowMask && path.length >= floor && path.length <= floor + 1) eligible.push(mask);
  });
  return decode(eligible[Math.floor(random() * eligible.length)]);
}
