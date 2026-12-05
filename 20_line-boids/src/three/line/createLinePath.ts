import { CatmullRomCurve3, MathUtils, Vector3 } from "three/webgpu";
import type { GlyphLayout } from "../../state/greetingAtom";
import { STROKE_FONT_PX, STROKES, type StrokeScript } from "./strokes";

/** 画面の外へどれだけはみ出した位置から始めて終えるか（画面の半分の大きさに対する割合） */
const OFFSCREEN_RATIO = 1.15;
/** 文字の範囲が線のどこにあたるかを求めるときの、曲線の分割数 */
const LENGTH_DIVISIONS = 4000;

/**
 * 1 文字ぶんの線が、線の長さの何割から何割までにあたるか（0〜1）。
 * 次の文字へつなぐ線もその文字に含める。最後の文字はその文字の最後の点まで。
 */
export interface GlyphRange {
  start: number;
  end: number;
}

/** 画面の px をワールド座標（z=0）に変える */
export type ToWorld = (x: number, y: number) => Vector3;

/**
 * 画面左上の外 → 文字の各画の点 → 画面右下の外 を通る曲線を作り、等間隔の点に分ける。
 * 文字の点は HTML の文字の位置（glyphs）に合わせ、script のフォントで拾った点を使う。halfWidth / halfHeight は z=0 で見えている範囲の半分。
 * jitter は文字の各点を縦横それぞれ ±jitter の範囲でランダムにずらす幅（文字を 200px で描いたときの px）。
 * 画の点がない文字があれば null を返す（その言語では線を出さない）。
 */
export const createLinePath = (
  script: StrokeScript,
  glyphs: readonly GlyphLayout[],
  toWorld: ToWorld,
  halfWidth: number,
  halfHeight: number,
  segments: number,
  jitter: number,
) => {
  const glyphPoints: Vector3[][] = [];
  for (const { char, left, centerY, fontSize } of glyphs) {
    const strokes = STROKES[script][char];
    if (!strokes) {
      return null;
    }
    const scale = fontSize / STROKE_FONT_PX;
    glyphPoints.push(
      strokes.flat().map(([x, y]) => {
        const jx = x + MathUtils.randFloatSpread(jitter * 2);
        const jy = y + MathUtils.randFloatSpread(jitter * 2);
        return toWorld(left + jx * scale, centerY + jy * scale);
      }),
    );
  }

  const start = new Vector3(
    -halfWidth * OFFSCREEN_RATIO,
    halfHeight * OFFSCREEN_RATIO,
    0,
  );
  const end = new Vector3(
    halfWidth * OFFSCREEN_RATIO,
    -halfHeight * OFFSCREEN_RATIO,
    0,
  );

  // centripetal は点の間隔が不揃いでも輪や行き過ぎが出にくい
  const controlPoints = [start, ...glyphPoints.flat(), end];
  const curve = new CatmullRomCurve3(controlPoints, false, "centripetal");

  // 制御点 i は曲線のパラメータ i / (n - 1) を通る。そこまでの長さを全長で割って位置の割合にする
  const lengths = curve.getLengths(LENGTH_DIVISIONS);
  const total = lengths[LENGTH_DIVISIONS];
  const ratioAt = (index: number) =>
    lengths[
      Math.round((index / (controlPoints.length - 1)) * LENGTH_DIVISIONS)
    ] / total;

  // 文字ごとの最初と最後の点が、制御点の何番目か（先頭の start の分 1 からはじまる）
  const firstIndices = glyphPoints.map((_, i) =>
    glyphPoints.slice(0, i).reduce((sum, points) => sum + points.length, 1),
  );
  const ranges: GlyphRange[] = glyphPoints.map((points, i) => {
    const isLast = i === glyphPoints.length - 1;
    return {
      start: ratioAt(firstIndices[i]),
      end: ratioAt(
        isLast ? firstIndices[i] + points.length - 1 : firstIndices[i + 1],
      ),
    };
  });

  return { points: curve.getSpacedPoints(segments), glyphs: ranges };
};

/** createLinePath が作る線の道筋 */
export type LinePath = NonNullable<ReturnType<typeof createLinePath>>;
