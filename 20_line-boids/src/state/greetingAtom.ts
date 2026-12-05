import { atom } from "jotai";
import type { StrokeScript } from "../three/line/strokes";
import type { Progress } from "./progress";

/** HTML の 1 文字の位置（画面の左上を原点とした px）。空白は含めない */
export interface GlyphLayout {
  char: string;
  /** 文字の左端 */
  left: number;
  /** 文字の上下中央 */
  centerY: number;
  /** 文字の大きさ */
  fontSize: number;
}

/** 線の進み具合。Text のタイムラインだけが書き換え、線は毎フレームこれを読んで描く */
export interface LineProgress {
  /** 線の先端の位置（線の長さに対する割合） */
  head: Progress;
  /** 文字ごとに、その文字の上の線をどれだけ消したか（0〜1） */
  glyphLineFade: Progress[];
}

/** 今表示している「こんにちは！」の文字の位置と、線の進み具合 */
export interface Greeting {
  /** 何番目の言語か。変わったら線を作り直す */
  index: number;
  /** どのフォントで拾った画の点を使うか */
  script: StrokeScript;
  glyphs: GlyphLayout[];
  progress: LineProgress;
}

/** Text（HTML）が書き込み、Scene（canvas）が読む */
export const greetingAtom = atom<Greeting | null>(null);
