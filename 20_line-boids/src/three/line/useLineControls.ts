import { folder, useControls } from "leva";

/** leva で選べるイージング（gsap の名前） */
export const EASES = [
  "none",
  "power1.out",
  "power2.out",
  "power3.out",
  "power1.inOut",
  "power2.inOut",
  "sine.out",
  "sine.inOut",
  "expo.out",
];

/**
 * leva のパネルに線の調整項目を出し、現在の値を返す。
 * 時間の値（duration など）は Text のタイムラインが、見た目の値は線が使う。
 */
export const useLineControls = () => {
  return useControls("Line", {
    /** 線の先端が始点から終点まで進む秒数 */
    duration: { value: 5, min: 1, max: 30, step: 0.5 },
    /** 線の先端の進み方 */
    lineEase: { label: "ease", value: "none", options: EASES },
    /** 線の太さ（画面の px） */
    lineWidth: { value: 0.5, min: 0.1, max: 20, step: 0.1 },
    /** 線の見える長さ（線の全長に対する割合）。先端からこの長さだけ見せる */
    trail: { value: 0.2, min: 0.01, max: 1, step: 0.01 },
    /** 点をずらす幅（文字を 200px で描いたときの px） */
    jitter: { value: 8, min: 0, max: 40, step: 0.5 },
    /** 点をずらした線の本数（ずらさない線とは別） */
    jitteredLines: { value: 4, min: 0, max: 12, step: 1 },
    FadeOut: folder({
      /** 文字が出きってから、その文字の上の線が消え始めるまでの秒数 */
      lineFadeDelay: { label: "delay", value: 0.5, min: 0, max: 5, step: 0.05 },
      /** 文字の上の線がフェードアウトする時間（秒） */
      lineFade: { label: "duration", value: 1, min: 0.05, max: 5, step: 0.05 },
    }),
    Wave: folder({
      /** 波の細かさ。線の長さ 1 あたりの山の数で、大きいほど短い間隔で揺れる */
      waveFrequency: {
        label: "frequency",
        value: 0.15,
        min: 0,
        max: 5,
        step: 0.01,
      },
      /** 線ごとに波の間隔をばらつかせる割合。0.3 なら frequency の ±30% */
      waveFrequencyOffset: {
        label: "frequencyOffset",
        value: 0.5,
        min: 0,
        max: 1,
        step: 0.01,
      },
      /** 揺れる幅（ワールド座標） */
      waveAmplitude: {
        label: "amplitude",
        value: 0.03,
        min: 0,
        max: 2,
        step: 0.01,
      },
      /** 波が線に沿って進む速さ */
      waveSpeed: { label: "speed", value: 0.5, min: 0, max: 5, step: 0.01 },
    }),
    Gradient: folder({
      colorA: "#c8952a",
      colorB: "#b79966",
      /** グラデーションが画面の対角線に何周ぶん並ぶか */
      scale: { value: 4, min: 0.1, max: 5, step: 0.1 },
      /** グラデーションが流れる速さ */
      speed: { value: 1, min: 0, max: 3, step: 0.01 },
    }),
  });
};

/** leva で調整する線の値 */
export type LineParams = ReturnType<typeof useLineControls>;
