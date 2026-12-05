import { useFrame, useThree } from "@react-three/fiber";
import { useAtomValue } from "jotai";
import { useEffect, useMemo } from "react";
import { Vector3 } from "three/webgpu";
import { greetingAtom } from "../../state/greetingAtom";
import { createLinePath } from "./createLinePath";
import { createStreamLine } from "./createStreamLine";
import type { LineParams } from "./useLineControls";

/** 線を細かく分ける数。多いほど曲線がなめらかになる */
const SEGMENTS = 4000;

interface StreamLinesProps {
  /** leva で調整した線の値 */
  params: LineParams;
}

/**
 * 左上から伸びて「こんにちは！」を書きながら右下へ抜ける線。
 * 文字の点どおりの線 1 本と、点をランダムにずらした線を重ねる。
 * 点は HTML の文字の位置に合わせて置き、先端の位置と文字ごとの消え方は Text のタイムラインが決める。
 */
export const StreamLines = ({ params }: StreamLinesProps) => {
  const greeting = useAtomValue(greetingAtom);
  const size = useThree((state) => state.size);
  const viewport = useThree((state) => state.viewport);

  // 言語・文字の位置・画面の大きさ・ずらす幅・本数が変わったら作り直す
  const lines = useMemo(() => {
    if (!greeting) {
      return [];
    }
    // z=0 で見えている範囲（ワールド座標）の半分
    const halfWidth = viewport.width / 2;
    const halfHeight = viewport.height / 2;
    const toWorld = (x: number, y: number) =>
      new Vector3(
        (x / size.width - 0.5) * viewport.width,
        (0.5 - y / size.height) * viewport.height,
        0,
      );
    const jitters = [
      0,
      ...Array<number>(params.jitteredLines).fill(params.jitter),
    ];
    return jitters.flatMap((jitter) => {
      const path = createLinePath(
        greeting.script,
        greeting.glyphs,
        toWorld,
        halfWidth,
        halfHeight,
        SEGMENTS,
        jitter,
      );
      return path
        ? [createStreamLine(path, Math.hypot(halfWidth, halfHeight))]
        : [];
    });
  }, [greeting, size, viewport, params.jitter, params.jitteredLines]);

  useEffect(() => {
    return () => {
      for (const line of lines) {
        line.dispose();
      }
    };
  }, [lines]);

  useFrame(({ clock }) => {
    if (!greeting) {
      return;
    }
    for (const line of lines) {
      line.update({
        head: greeting.progress.head.value,
        time: clock.elapsedTime,
        params,
        glyphLineFade: greeting.progress.glyphLineFade,
      });
    }
  });

  return (
    <>
      {lines.map(({ line }) => (
        <primitive key={line.uuid} object={line} />
      ))}
    </>
  );
};
