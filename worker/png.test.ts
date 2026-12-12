import { expect, test } from 'bun:test';
import { crc32, inflateSync } from 'node:zlib';
import { encodePNG } from './png';

test('indexed PNG preserves the palette and pixel rows, with valid chunk lengths and CRCs', async () => {
  const palette = Uint8Array.from({ length: 768 }, (_, i) => (i * 53 + 19) % 256);
  const rows = Uint8Array.of(0, 0, 1, 255, 0, 3, 2, 1);
  const png = await encodePNG(3, 2, rows, palette);
  expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);

  let offset = 8;
  const view = new DataView(png.buffer);
  const chunks = new Map<string, Uint8Array>();
  while (offset < png.length) {
    const length = view.getUint32(offset);
    const start = offset + 4;
    const end = start + 4 + length;
    const name = String.fromCharCode(...png.subarray(start, start + 4));
    expect(view.getUint32(end)).toBe(crc32(png.subarray(start, end)));
    chunks.set(name, png.subarray(start + 4, end));
    offset = end + 4;
  }
  expect(offset).toBe(png.length);
  expect([...chunks.keys()]).toEqual(['IHDR', 'PLTE', 'IDAT', 'IEND']);
  expect([...chunks.get('IHDR')!]).toEqual([0, 0, 0, 3, 0, 0, 0, 2, 8, 3, 0, 0, 0]);
  expect(chunks.get('PLTE')).toEqual(palette);
  expect([...inflateSync(chunks.get('IDAT')!)]).toEqual([...rows]);
  expect(chunks.get('IEND')!.length).toBe(0);
});

test('indexed PNG rejects mismatched buffers or zero dimensions', async () => {
  const palette = new Uint8Array(768);
  await expect(encodePNG(1, 1, new Uint8Array(1), palette)).rejects.toThrow(RangeError);
  await expect(encodePNG(1, 1, new Uint8Array(2), palette.subarray(0, 16))).rejects.toThrow(RangeError);
  await expect(encodePNG(0, 2, new Uint8Array(2), palette)).rejects.toThrow(RangeError);
});
