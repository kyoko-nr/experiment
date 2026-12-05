import { uniformArray } from "three/tsl";
import type { Progress } from "../../state/progress";

/**
 * タイムラインが動かす値の並び（文字ごとの進み具合）を、シェーダーで番号から引ける uniform の配列にする。
 * set で毎フレーム今の値を書き写す。count が 0 でも 1 つは用意する（空の配列はシェーダーに渡せない）。
 */
export const createProgressUniforms = (count: number) => {
  const values: number[] = Array.from({ length: Math.max(count, 1) }, () => 0);
  const node = uniformArray<"float">(values, "float");

  const set = (progresses: readonly Progress[]) => {
    for (const [i, { value }] of progresses.entries()) {
      node.array[i] = value;
    }
  };

  return { node, set };
};
