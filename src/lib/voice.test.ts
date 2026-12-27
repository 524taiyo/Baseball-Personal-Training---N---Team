import { describe, expect, it } from "vitest";
import { appendText, encodeWav, isSilent, isVoiceWav, VOICE_SAMPLE_RATE } from "./voice";

const tone = (seconds: number) => new Float32Array(seconds * VOICE_SAMPLE_RATE).fill(0.5);

describe("音声", () => {
  it("作ったWAVを受け付け、30秒を超えた分は切る", () => {
    const wav = new Uint8Array(encodeWav(tone(1)));
    expect(wav.length).toBe(44 + VOICE_SAMPLE_RATE * 2);
    expect(isVoiceWav(wav)).toBe(true);
    expect(encodeWav(tone(40)).byteLength).toBe(44 + 30 * VOICE_SAMPLE_RATE * 2);
  });
  it("振り切れた音も、逆の音に変わらない", () => {
    const view = new DataView(encodeWav(new Float32Array([2, -2])));
    expect([view.getInt16(44, true), view.getInt16(46, true)]).toEqual([32767, -32767]);
  });
  it("別の形式・長すぎる音声・空は受け付けない", () => {
    const wav = new Uint8Array(encodeWav(tone(1)));
    const slow = wav.slice();
    new DataView(slow.buffer).setUint32(24, 8000, true);
    const long = new Uint8Array(44 + 33 * VOICE_SAMPLE_RATE * 2);
    long.set(wav.subarray(0, 44));
    for (const bytes of [slow, long, wav.subarray(0, 44), new Uint8Array(), new Uint8Array(100)]) {
      expect(isVoiceWav(bytes)).toBe(false);
    }
  });
  it("無音と、短すぎる音を見分ける", () => {
    expect(isSilent(new Float32Array(VOICE_SAMPLE_RATE))).toBe(true);
    expect(isSilent(tone(0.1))).toBe(true);
    expect(isSilent(tone(1))).toBe(false);
  });
  it("元の文章の後ろに足す", () => {
    expect(appendText("", "体が開く")).toBe("体が開く");
    expect(appendText("軸足が弱い\n", "体が開く")).toBe("軸足が弱い\n体が開く");
  });
});
