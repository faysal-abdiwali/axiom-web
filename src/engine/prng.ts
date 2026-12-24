import type { BabelCoordinate } from './types';

export const BABEL_LIMITS = {
  MIN_WALL: 1,
  MAX_WALL: 4,
  MIN_SHELF: 1,
  MAX_SHELF: 5,
  MIN_VOLUME: 1,
  MAX_VOLUME: 32,
  MIN_PAGE: 1,
  MAX_PAGE: 410,
} as const;

export const DEFAULT_COORDINATE: BabelCoordinate = {
  hex: '042A',
  wall: 2,
  shelf: 3,
  volume: 12,
  page: 8,
};

export function hashString32(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampCoordinate(coord: BabelCoordinate): BabelCoordinate {
  const cleanHex =
    coord.hex
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, '')
      .slice(0, 12) || '0001';

  const wall = Math.min(BABEL_LIMITS.MAX_WALL, Math.max(BABEL_LIMITS.MIN_WALL, Math.round(coord.wall || 1)));
  const shelf = Math.min(BABEL_LIMITS.MAX_SHELF, Math.max(BABEL_LIMITS.MIN_SHELF, Math.round(coord.shelf || 1)));
  const volume = Math.min(BABEL_LIMITS.MAX_VOLUME, Math.max(BABEL_LIMITS.MIN_VOLUME, Math.round(coord.volume || 1)));
  const page = Math.min(BABEL_LIMITS.MAX_PAGE, Math.max(BABEL_LIMITS.MIN_PAGE, Math.round(coord.page || 1)));

  return { hex: cleanHex, wall, shelf, volume, page };
}

export function formatCoordinate(coord: BabelCoordinate): string {
  const c = clampCoordinate(coord);
  const v = String(c.volume).padStart(2, '0');
  const p = String(c.page).padStart(3, '0');
  return `HEX-${c.hex} / W${c.wall} / S${c.shelf} / V${v} / P${p}`;
}

export function parseCoordinate(address: string): BabelCoordinate | null {
  const trimmed = address.trim().toUpperCase();
  const fullMatch = trimmed.match(
    /^(?:HEX-)?([0-9A-Z]{1,12})\s*[/\-|,\s]+\s*W?(\d+)\s*[/\-|,\s]+\s*S?(\d+)\s*[/\-|,\s]+\s*V?(\d+)\s*[/\-|,\s]+\s*P?(\d+)$/
  );
  if (!fullMatch) return null;

  return clampCoordinate({
    hex: fullMatch[1],
    wall: Number(fullMatch[2]),
    shelf: Number(fullMatch[3]),
    volume: Number(fullMatch[4]),
    page: Number(fullMatch[5]),
  });
}

export function coordinateToSeed(coord: BabelCoordinate): number {
  const canonical = formatCoordinate(coord);
  return hashString32(canonical);
}

export function seedToCoordinate(seed: number): BabelCoordinate {
  const s = seed >>> 0;
  const wall = (s % BABEL_LIMITS.MAX_WALL) + 1;
  const shelf = (Math.floor(s / 4) % BABEL_LIMITS.MAX_SHELF) + 1;
  const volume = (Math.floor(s / 20) % BABEL_LIMITS.MAX_VOLUME) + 1;
  const page = (Math.floor(s / 640) % BABEL_LIMITS.MAX_PAGE) + 1;
  const hexNum = (s ^ 0xa5a55a5a) >>> 0;
  const hex = hexNum.toString(16).toUpperCase().padStart(4, '0').slice(0, 6);
  return { hex, wall, shelf, volume, page };
}

export function stepCoordinate(coord: BabelCoordinate, deltaPages: number): BabelCoordinate {
  const c = clampCoordinate(coord);
  const pagesPerVolume = BABEL_LIMITS.MAX_PAGE;
  const pagesPerShelf = pagesPerVolume * BABEL_LIMITS.MAX_VOLUME;
  const pagesPerWall = pagesPerShelf * BABEL_LIMITS.MAX_SHELF;
  const pagesPerHex = pagesPerWall * BABEL_LIMITS.MAX_WALL;

  const linearIndex =
    (c.wall - 1) * pagesPerWall +
    (c.shelf - 1) * pagesPerShelf +
    (c.volume - 1) * pagesPerVolume +
    (c.page - 1);

  const wrapped = ((linearIndex + deltaPages) % pagesPerHex + pagesPerHex) % pagesPerHex;

  const wall = Math.floor(wrapped / pagesPerWall) + 1;
  const remWall = wrapped % pagesPerWall;
  const shelf = Math.floor(remWall / pagesPerShelf) + 1;
  const remShelf = remWall % pagesPerShelf;
  const volume = Math.floor(remShelf / pagesPerVolume) + 1;
  const page = (remShelf % pagesPerVolume) + 1;

  return {
    hex: c.hex,
    wall,
    shelf,
    volume,
    page,
  };
}

export function randomCoordinate(rngSeed?: number): BabelCoordinate {
  const seed = rngSeed !== undefined ? rngSeed : Math.floor(Math.random() * 0xffffffff);
  const rng = createRng(seed);
  const hexVal = Math.floor(rng() * 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, '0');
  return {
    hex: hexVal,
    wall: Math.floor(rng() * BABEL_LIMITS.MAX_WALL) + 1,
    shelf: Math.floor(rng() * BABEL_LIMITS.MAX_SHELF) + 1,
    volume: Math.floor(rng() * BABEL_LIMITS.MAX_VOLUME) + 1,
    page: Math.floor(rng() * BABEL_LIMITS.MAX_PAGE) + 1,
  };
}

export function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}
