/** タイムラインが動かす値 1 つ。gsap は数値そのものではなくオブジェクトのプロパティを動かすので包む */
export interface Progress {
  value: number;
}

/** 0 から始まる Progress を count 個作る */
export const createProgresses = (count: number): Progress[] =>
  Array.from({ length: count }, () => ({ value: 0 }));
