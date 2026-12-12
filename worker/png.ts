const signature = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) {
    crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return crc;
});

/** Encode already-filtered, 8-bit indexed scanlines with the supplied RGB palette. */
export async function encodePNG(
  width: number,
  height: number,
  scanlines: Uint8Array<ArrayBuffer>,
  palette: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!Number.isInteger(width) || !Number.isInteger(height)
    || width < 1 || width > 0x7fffffff || height < 1 || height > 0x7fffffff
    || scanlines.length !== (width + 1) * height || palette.length !== 256 * 3) {
    throw new RangeError('Invalid indexed PNG dimensions, scanlines or palette');
  }

  const header = new Uint8Array(13);
  const dimensions = new DataView(header.buffer);
  dimensions.setUint32(0, width);
  dimensions.setUint32(4, height);
  header[8] = 8; // Bits per pixel
  header[9] = 3; // Indexed colour

  const deflated = new Blob([scanlines]).stream().pipeThrough(new CompressionStream('deflate'));
  const compressed = new Uint8Array(await new Response(deflated).arrayBuffer());
  const result = new Uint8Array(signature.length + 4 * 12 + header.length + palette.length + compressed.length);
  result.set(signature);
  const view = new DataView(result.buffer);
  let offset = signature.length;

  function chunk(type: string, bytes: Uint8Array<ArrayBuffer>) {
    view.setUint32(offset, bytes.length);
    const start = offset + 4;
    for (let i = 0; i < 4; i++) result[start + i] = type.charCodeAt(i);
    result.set(bytes, start + 4);
    const end = start + 4 + bytes.length;
    let crc = 0xffffffff;
    for (let i = start; i < end; i++) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ result[i]) & 0xff];
    }
    view.setUint32(end, crc ^ 0xffffffff);
    offset = end + 4;
  }

  chunk('IHDR', header);
  chunk('PLTE', palette);
  chunk('IDAT', compressed);
  chunk('IEND', new Uint8Array());
  return result;
}
