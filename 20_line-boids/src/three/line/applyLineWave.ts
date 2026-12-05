/** 波のかけ方 */
interface LineWave {
  /** 波の細かさ。線の長さ 1 あたりの山の数で、大きいほど短い間隔で揺れる */
  frequency: number;
  /** 揺れる幅（ワールド座標） */
  amplitude: number;
  /** 波が線に沿って進む速さ */
  speed: number;
  /** 線ごとに波の位置をずらすための位相 */
  phase: number;
}

/**
 * 点の列から、各点の線に沿った距離と、線に垂直な向き（xy 平面）を求める。
 * 波を毎フレームかけるときに使うので、最初に 1 回だけ計算する。
 */
export const measureLine = (basePoints: Float32Array) => {
  const count = basePoints.length / 3;
  const distances = new Float32Array(count);
  const normals = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const prev = Math.max(i - 1, 0);
    const next = Math.min(i + 1, count - 1);
    const tx = basePoints[next * 3] - basePoints[prev * 3];
    const ty = basePoints[next * 3 + 1] - basePoints[prev * 3 + 1];
    const length = Math.hypot(tx, ty) || 1;
    // 進む向きを 90 度回したものが線に垂直な向き
    normals[i * 2] = -ty / length;
    normals[i * 2 + 1] = tx / length;
    if (i > 0) {
      const dx = basePoints[i * 3] - basePoints[(i - 1) * 3];
      const dy = basePoints[i * 3 + 1] - basePoints[(i - 1) * 3 + 1];
      distances[i] = distances[i - 1] + Math.hypot(dx, dy);
    }
  }
  return { distances, normals };
};

/**
 * 元の点 basePoints（xyz の並び）を、線に沿って進む sin 波で線に垂直な向きにずらし、
 * 線の区間ごとの [始点 xyz, 終点 xyz] の並び segments に書き込む。
 * 書き込むのは先頭から pointCount 個の点まで（まだ描かない区間は計算しない）。
 */
export const applyLineWave = (
  basePoints: Float32Array,
  { distances, normals }: ReturnType<typeof measureLine>,
  segments: Float32Array,
  pointCount: number,
  time: number,
  { frequency, amplitude, speed, phase }: LineWave,
) => {
  for (let i = 0; i < pointCount; i++) {
    const offset =
      Math.sin(
        (distances[i] * frequency - time * speed) * Math.PI * 2 + phase,
      ) * amplitude;
    const x = basePoints[i * 3] + normals[i * 2] * offset;
    const y = basePoints[i * 3 + 1] + normals[i * 2 + 1] * offset;
    const z = basePoints[i * 3 + 2];
    // 点 i は区間 i の始点であり、区間 i - 1 の終点でもある
    if (i < pointCount - 1) {
      segments[i * 6] = x;
      segments[i * 6 + 1] = y;
      segments[i * 6 + 2] = z;
    }
    if (i > 0) {
      segments[(i - 1) * 6 + 3] = x;
      segments[(i - 1) * 6 + 4] = y;
      segments[(i - 1) * 6 + 5] = z;
    }
  }
};
