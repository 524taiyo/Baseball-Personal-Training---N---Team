import type { Conversion } from "mediabunny";

const SHORT_SIDE = 720;
const BITS_PER_SECOND = 3_000_000;
// 120や240コマで撮ったスローの動画は、60コマまでに減らす
const MAX_FRAME_RATE = 60;
// 機種によっては変換が途中で止まったままになるため、進まなければ打ち切る
const STALL_MS = 15_000;
const LIMIT_MS = 90_000;

/**
 * 送る前に、端末の中で動画を小さくする（短い辺720、MP4）。撮影場所などの情報も入らない。
 * 小さくできない機種や動画では null を返し、元の動画をそのまま送る。
 */
export async function compressVideo(
  file: File,
  onProgress: (percent: number) => void,
): Promise<File | null> {
  if (typeof VideoEncoder === "undefined") return null;
  let conversion: Conversion | undefined;
  let stop: (() => void) | undefined;
  const limit = setTimeout(() => stop?.(), LIMIT_MS);
  let stall: ReturnType<typeof setTimeout> | undefined;
  const stopped = new Promise<null>((resolve) => (stop = () => resolve(null)));
  const moving = () => {
    clearTimeout(stall);
    stall = setTimeout(() => stop?.(), STALL_MS);
  };
  const convert = async () => {
    // 送るときだけ必要な部品なので、画面を開いたときには読み込まない
    const {
      ALL_FORMATS,
      BlobSource,
      BufferTarget,
      Conversion,
      Input,
      Mp4OutputFormat,
      Output,
      Quality,
    } = await import("mediabunny");
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    const [video, audio] = await Promise.all([
      input.getPrimaryVideoTrack(),
      input.getPrimaryAudioTrack(),
    ]);
    if (!video) return null;
    // もともと軽い動画は、画質を落とさずそのまま送る
    const seconds = await input.computeDuration();
    if ((file.size * 8) / seconds <= BITS_PER_SECOND * 1.3) return null;
    const [width, height, { averagePacketRate }] = await Promise.all([
      video.getDisplayWidth(),
      video.getDisplayHeight(),
      video.computePacketStats(120),
    ]);
    const scale = Math.min(1, SHORT_SIDE / Math.min(width, height));
    const even = (value: number) => Math.round((value * scale) / 2) * 2;
    const target = new BufferTarget();
    conversion = await Conversion.init({
      input,
      output: new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target }),
      tracks: "primary",
      video: {
        codec: "avc",
        width: even(width),
        height: even(height),
        fit: "fill",
        quality: new Quality({ bitrate: BITS_PER_SECOND }),
        keyFrameInterval: 1,
        forceTranscode: true,
        // 渡さないと30コマとみなされ、60コマの動画が目標の2倍の大きさになる
        frameRate: Math.min(MAX_FRAME_RATE, Math.max(1, Math.round(averagePacketRate))),
      },
      // 撮影場所や日時を引き継がない
      tags: {},
      showWarnings: false,
    });
    const kept = conversion.utilizedTracks;
    // 音が消えるくらいなら、元の動画を送る
    if (!conversion.isValid || !kept.includes(video) || (audio && !kept.includes(audio))) {
      return null;
    }
    conversion.onProgress = (progress) => {
      moving();
      onProgress(Math.min(99, Math.round(progress * 100)));
    };
    await conversion.execute();
    const buffer = target.buffer;
    if (!buffer || buffer.byteLength === 0 || buffer.byteLength >= file.size) return null;
    return new File([buffer], "video.mp4", { type: "video/mp4" });
  };
  moving();
  try {
    return await Promise.race([convert(), stopped]);
  } catch {
    return null;
  } finally {
    clearTimeout(limit);
    clearTimeout(stall);
    if (conversion && conversion.state !== "done") conversion.cancel().catch(() => {});
  }
}
