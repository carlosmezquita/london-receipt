import type { OfferState } from '../src/share-state';
import { drawOfferCard, type CardPainter } from './card-layout';
import { encodePNG } from './png';
import { skyline, width, inks as skylineInks } from '../src/skyline';

const WIDTH = 1200;
const HEIGHT = 630;
const STRIDE = WIDTH + 1; // Each PNG row starts with a zero filter byte.
const colorOffset = { ink: 0, green: 64, muted: 128, cliff: 192 };
const paper = [255, 254, 250];
const inks = [[20, 20, 19], [31, 78, 61], [96, 94, 86], [20, 20, 19]];
const palette = Uint8Array.from({ length: 256 * 3 }, (_, i) => {
  const channel = i % 3;
  const index = Math.floor(i / 3);
  const alpha = (index % 64) / 63;
  if (index >= 64 && index <= 70) {
    const hex = index === 64 ? '#ffe875' : skylineInks[index-64];
    return parseInt(hex.slice(1+channel*2,3+channel*2),16);
  }
  const base = index >= 192 ? [255,232,117] : paper;
  return Math.round(base[channel] + alpha * (inks[Math.floor(index / 64)][channel] - base[channel]));
});

type FontStyle = Parameters<CardPainter['text']>[4];
interface Glyph<Mask> {
  left: number;
  top: number;
  width: number;
  height: number;
  advance: number;
  mask: Mask;
}
interface Artwork<Mask> {
  fonts: Record<FontStyle, { size: number; glyphs: Record<string, Glyph<Mask>> }>;
}
type Assets = { fetch(request: Request): Promise<Response> };
let memoizedArt: Artwork<Uint8Array> | undefined;

function decode(encoded: string) {
  const raw = atob(encoded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function getArt(assets: Assets, origin: string) {
  if (memoizedArt) return memoizedArt;
  const response = await assets.fetch(new Request(new URL('/og/receipt-art-v2.bin', origin)));
  if (!response.ok || !response.body) throw new Error('Share card artwork is unavailable');
  const inflated = response.body.pipeThrough(new DecompressionStream('gzip'));
  const encoded: Artwork<string> = await new Response(inflated).json();
  const fonts = {} as Artwork<Uint8Array>['fonts'];
  for (const style of Object.keys(encoded.fonts) as FontStyle[]) {
    const { size, glyphs } = encoded.fonts[style];
    const decoded: Record<string, Glyph<Uint8Array>> = {};
    for (const [letter, glyph] of Object.entries(glyphs)) {
      decoded[letter] = { ...glyph, mask: decode(glyph.mask) };
    }
    fonts[style] = { size, glyphs: decoded };
  }
  memoizedArt = { fonts };
  return memoizedArt;
}

function paintGlyph(pixels: Uint8Array, glyph: Glyph<Uint8Array>, x: number, y: number, scale: number, ink: number) {
  const { width, height, mask } = glyph;
  const right = Math.min(WIDTH, Math.ceil(x + width * scale - 0.5));
  const bottom = Math.min(HEIGHT, Math.ceil(y + height * scale - 0.5));
  const left = Math.max(0, Math.ceil(x - 0.5));
  for (let row = Math.max(0, Math.ceil(y - 0.5)); row < bottom; row++) {
    const v = Math.max(0, Math.min(height - 1, (row + 0.5 - y) / scale - 0.5));
    const line = Math.floor(v) * width;
    const nextLine = Math.min(line + width, (height - 1) * width);
    const dy = v - Math.floor(v);
    for (let col = left; col < right; col++) {
      const u = Math.max(0, Math.min(width - 1, (col + 0.5 - x) / scale - 0.5));
      const start = Math.floor(u), end = Math.min(start + 1, width - 1), dx = u - start;
      const upper = mask[line + start] * (1 - dx) + mask[line + end] * dx;
      const lower = mask[nextLine + start] * (1 - dx) + mask[nextLine + end] * dx;
      const alpha = Math.round(upper * (1 - dy) + lower * dy);
      if (alpha) pixels[row * STRIDE + col + 1] = ink + alpha;
    }
  }
}

export async function renderCard(state: OfferState, assets: Assets, origin: string) {
  const art = await getArt(assets, origin);
  const pixels = new Uint8Array(STRIDE * HEIGHT);
  const city = skyline();
  for (let i = 0; i < city.length; i++) {
    if (!city[i]) continue;
    const offset = (53 + Math.floor(i/width)*2)*STRIDE + 61 + (i%width)*2;
    pixels.fill(64+city[i],offset,offset+2);
    pixels.fill(64+city[i],offset+STRIDE,offset+STRIDE+2);
  }
  for (let y=44; y<586; y++) {
    if (y%16 < 9) pixels.fill(32,y*STRIDE+595,y*STRIDE+598);
  }
  drawOfferCard(state, {
    rule(y, x1 = 56, x2 = 1144) {
      const start = y * STRIDE + 1;
      pixels.fill(25, start + x1, start + x2);
    },
    text(value, x, baseline, size, style, color = 'ink', align = 'left', maxWidth = Infinity) {
      const font = art.fonts[style];
      const glyphs = Array.from(value, char => font.glyphs[char] ?? font.glyphs['?']);
      const width = glyphs.reduce((total, glyph) => total + glyph.advance, 0);
      const scale = Math.min(size / font.size, maxWidth / width);
      if (color === 'cliff') {
        const end = x + Math.round(width*scale) + 15;
        for (let y = 312; y < 407; y++) {
          const start = y*STRIDE;
          pixels.fill(64, start+x-17+Math.floor((407-y)/10), start+end-Math.floor((y-312)/11));
        }
      }
      let cursor = align === 'right' ? x - width * scale : x;
      for (const glyph of glyphs) {
        paintGlyph(pixels, glyph, cursor + glyph.left * scale, baseline + glyph.top * scale, scale, colorOffset[color]);
        cursor += glyph.advance * scale;
      }
    },
  });
  return encodePNG(WIDTH, HEIGHT, pixels, palette);
}
