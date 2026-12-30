import qrcode from 'qrcode-generator';

/** The QR code as one drawing: a square per dark dot, joined along each row. */
export function qrPath(text: string): { size: number; d: string } {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const size = q.getModuleCount();
  let d = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let n = 0;
      while (x + n < size && q.isDark(y, x + n)) n++;
      if (n) { d += `M${x} ${y}h${n}v1h-${n}z`; x += n; }
    }
  }
  return { size, d };
}
