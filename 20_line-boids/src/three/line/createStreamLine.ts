import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { Line2 } from "three/examples/jsm/lines/webgpu/Line2.js";
import {
  attribute,
  dot,
  mix,
  normalize,
  positionGeometry,
  sin,
  smoothstep,
  step,
  uniform,
  vec2,
} from "three/tsl";
import {
  Color,
  InstancedBufferAttribute,
  InterleavedBufferAttribute,
  Line2NodeMaterial,
  MathUtils,
} from "three/webgpu";
import type { Progress } from "../../state/progress";
import { applyLineWave, measureLine } from "./applyLineWave";
import type { LinePath } from "./createLinePath";
import { createProgressUniforms } from "./progressUniforms";
import type { LineParams } from "./useLineControls";

/** 1 フレームごとに受け取る値 */
interface FrameInput {
  /** 線の先端の位置（線の長さに対する割合）。1 を超えると先端は画面の外 */
  head: number;
  /** 波とグラデーションを動かす時刻（秒） */
  time: number;
  params: LineParams;
  /** 文字ごとに、その文字の上の線をどれだけ消したか（0〜1） */
  glyphLineFade: readonly Progress[];
}

/**
 * 道筋から太さのある線を作る。見えるのは先端から後ろ trail の長さだけで、尾は薄くする。
 * 文字の上の線は、文字ごとに glyphLineFade の分だけ消す。
 * 色は画面の対角線方向の位置と時間で決め、左上から右下へ流す。
 * diagonalLength は色の位置を 0〜1 程度にならすための、画面の対角線の長さの半分。
 * 線は毎フレーム、線に沿って進む sin 波で揺らす。波の位置と間隔は線ごとにランダムにずらす。
 */
export const createStreamLine = (
  { points, glyphs }: LinePath,
  diagonalLength: number,
) => {
  // 線ごとの波のずれ。位相は 0〜2π、間隔は -1〜1 を leva の frequencyOffset 倍して使う
  const wavePhase = Math.random() * Math.PI * 2;
  const waveFrequencyRandom = MathUtils.randFloatSpread(2);
  const uniforms = {
    uTime: uniform(0),
    uColorA: uniform(new Color()),
    uColorB: uniform(new Color()),
    /** 画面の対角線の上にグラデーションが何周ぶん並ぶか */
    uScale: uniform(1),
    /** グラデーションが流れる速さ */
    uSpeed: uniform(1),
    uHead: uniform(0),
    uTrail: uniform(0.2),
  };
  const glyphLineFades = createProgressUniforms(glyphs.length);

  /** 描く区間の数。points が n 個なら区間は n - 1 個 */
  const segmentCount = points.length - 1;
  const geometry = new LineGeometry();
  geometry.setPositions(points.flatMap((p) => [p.x, p.y, p.z]));
  // 各区間が線の長さの何割の位置にあるか。点は等間隔なので区間の番号から求まる
  const progressArray = Float32Array.from(
    { length: segmentCount },
    (_, i) => (i + 0.5) / segmentCount,
  );
  geometry.setAttribute(
    "instanceProgress",
    new InstancedBufferAttribute(progressArray, 1),
  );
  // 各区間がどの文字の上にあるか（空白を除いた文字の番号。文字の上でなければ -1）
  const glyphArray = progressArray.map((p) =>
    glyphs.findIndex(({ start, end }) => start <= p && p < end),
  );
  geometry.setAttribute(
    "instanceGlyph",
    new InstancedBufferAttribute(glyphArray, 1),
  );

  const material = new Line2NodeMaterial();
  material.transparent = true;
  material.depthWrite = false;
  // 線の各頂点がどちらの端か（positionGeometry.y）で、区間の始点と終点を選ぶ
  const segmentPos = positionGeometry.y
    .lessThan(0.5)
    .select(
      attribute("instanceStart", "vec3"),
      attribute("instanceEnd", "vec3"),
    );
  // 左上から右下へ向かう向きに沿った位置
  const along = dot(segmentPos.xy, normalize(vec2(1, -1))).div(diagonalLength);
  const phase = along
    .mul(uniforms.uScale)
    .sub(uniforms.uTime.mul(uniforms.uSpeed))
    .mul(Math.PI);
  material.colorNode = mix(
    uniforms.uColorA,
    uniforms.uColorB,
    sin(phase).mul(0.5).add(0.5),
  );

  // 先端から trail の長さだけ見せる。尾の後ろ半分で薄くしていく
  const progress = attribute("instanceProgress", "float");
  const tail = uniforms.uHead.sub(uniforms.uTrail);
  const trailAlpha = smoothstep(
    tail,
    tail.add(uniforms.uTrail.mul(0.5)),
    progress,
  ).mul(step(progress, uniforms.uHead));
  // 文字の上の区間は、その文字の消えた割合だけ薄くする（文字の上でない区間は -1 なので消さない）
  const glyph = attribute("instanceGlyph", "float");
  const lineFade = glyphLineFades.node
    .element(glyph.max(0).toInt())
    .mul(step(0, glyph));
  material.opacityNode = trailAlpha.mul(lineFade.oneMinus());

  const line = new Line2(geometry, material);
  line.frustumCulled = false;

  const basePoints = new Float32Array(points.flatMap((p) => [p.x, p.y, p.z]));
  const instanceStart = geometry.getAttribute("instanceStart");
  if (!(instanceStart instanceof InterleavedBufferAttribute)) {
    throw new Error("線の頂点が想定した形式になっていない");
  }
  const segmentBuffer = instanceStart.data;
  if (!(segmentBuffer.array instanceof Float32Array)) {
    throw new Error("線の頂点が想定した形式になっていない");
  }
  const segmentArray = segmentBuffer.array;
  const measured = measureLine(basePoints);

  /** 先端まで線を伸ばし、sin 波で揺らし、leva の値を反映する */
  const update = ({ head, time, params, glyphLineFade }: FrameInput) => {
    const drawCount = Math.min(Math.ceil(segmentCount * head), segmentCount);
    geometry.instanceCount = drawCount;
    applyLineWave(basePoints, measured, segmentArray, drawCount + 1, time, {
      frequency:
        params.waveFrequency *
        (1 + waveFrequencyRandom * params.waveFrequencyOffset),
      amplitude: params.waveAmplitude,
      speed: params.waveSpeed,
      phase: wavePhase,
    });
    segmentBuffer.needsUpdate = true;
    material.linewidth = params.lineWidth;
    uniforms.uTime.value = time;
    uniforms.uColorA.value.set(params.colorA);
    uniforms.uColorB.value.set(params.colorB);
    uniforms.uScale.value = params.scale;
    uniforms.uSpeed.value = params.speed;
    uniforms.uHead.value = head;
    uniforms.uTrail.value = params.trail;
    glyphLineFades.set(glyphLineFade);
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
  };

  return { line, update, dispose };
};
