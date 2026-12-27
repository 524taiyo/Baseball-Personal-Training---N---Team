export const VOICE_MAX_SECONDS = 30;
/** 音声認識は16kHzで行われるため、それ以上の細かさは送らない */
export const VOICE_SAMPLE_RATE = 16_000;

const HEADER_BYTES = 44;
// 止める操作の遅れと、変換の端数の分
const MARGIN_SECONDS = 2;
const MIN_SECONDS = 0.3;
const SILENCE_LEVEL = 0.01;

/** 端末ごとに違う録音形式を、どの端末でも同じWAV（16bit・モノラル）にそろえる */
export function encodeWav(samples: Float32Array): ArrayBuffer {
  const length = Math.min(samples.length, VOICE_MAX_SECONDS * VOICE_SAMPLE_RATE);
  const buffer = new ArrayBuffer(HEADER_BYTES + length * 2);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) =>
    [...text].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
  write(0, "RIFF");
  view.setUint32(4, buffer.byteLength - 8, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, VOICE_SAMPLE_RATE, true);
  view.setUint32(28, VOICE_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, length * 2, true);
  for (let index = 0; index < length; index++) {
    const value = Math.max(-1, Math.min(1, samples[index] ?? 0));
    view.setInt16(HEADER_BYTES + index * 2, value * 0x7fff, true);
  }
  return buffer;
}

/** 声が入っていないか。無音を送ると、話していない文が返ることがある */
export function isSilent(samples: Float32Array): boolean {
  if (samples.length < MIN_SECONDS * VOICE_SAMPLE_RATE) return true;
  return !samples.some((value) => Math.abs(value) > SILENCE_LEVEL);
}

/** このアプリが作った、上限の長さまでのWAVか */
export function isVoiceWav(bytes: Uint8Array): boolean {
  const maxBytes = HEADER_BYTES + (VOICE_MAX_SECONDS + MARGIN_SECONDS) * VOICE_SAMPLE_RATE * 2;
  if (bytes.length <= HEADER_BYTES || bytes.length > maxBytes) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  return (
    text(0, 4) === "RIFF" &&
    text(8, 16) === "WAVEfmt " &&
    view.getUint16(22, true) === 1 &&
    view.getUint32(24, true) === VOICE_SAMPLE_RATE &&
    view.getUint16(34, true) === 16
  );
}

/** 書いてある文章を消さず、後ろに足す */
export function appendText(current: string, spoken: string): string {
  return current.trim() ? `${current.trimEnd()}\n${spoken}` : spoken;
}
