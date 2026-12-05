import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useSetAtom } from "jotai";
import { useControls } from "leva";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { type GlyphLayout, greetingAtom } from "../state/greetingAtom";
import { createProgresses } from "../state/progress";
import type { StrokeScript } from "../three/line/strokes";
import { EASES, type LineParams } from "../three/line/useLineControls";

gsap.registerPlugin(useGSAP);

/**
 * 順番に表示する「こんにちは！」（日本語・英語・韓国語・スペイン語・中国語・フランス語）。
 * font は style.css の @theme で決めた言語ごとの serif 体。lang は同じ漢字を言語に合った字形で出すために付ける。
 * script は線が使う画の点の種類（font と同じフォントで拾ったもの）
 */
const GREETINGS: readonly {
  text: string;
  lang: string;
  font: string;
  script: StrokeScript;
}[] = [
  { text: "こんにちは！", lang: "ja", font: "font-ja", script: "ja" },
  { text: "Hello!", lang: "en", font: "font-latin", script: "latin" },
  { text: "안녕하세요!", lang: "ko", font: "font-ko", script: "ko" },
  { text: "¡Hola!", lang: "es", font: "font-latin", script: "latin" },
  { text: "你好！", lang: "zh-Hans", font: "font-zh", script: "zh" },
  { text: "Bonjour !", lang: "fr", font: "font-latin", script: "latin" },
];

interface TextProps {
  /** leva で調整した線の値（線の時間をタイムラインに並べるのに使う） */
  line: LineParams;
}

/**
 * 文字の演出。
 * 線が左上から伸びて文字を書き、文字が 1 文字ずつフェードインし、その文字の上の線が消える。
 * 全部出たら少し表示してからフェードアウトし、次の言語に切り替える。最後の次は最初に戻る。
 * 文字の位置は greetingAtom に書き込み、線（canvas）はその位置に合わせて文字を書く。
 */
export const Text = ({ line }: TextProps) => {
  const container = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [index, setIndex] = useState(0);
  const setGreeting = useSetAtom(greetingAtom);

  const { textDelay, charInterval, charFade, charEase, hold, fadeOut } =
    useControls("Text", {
      /** 線が伸び始めてから、最初の文字がフェードインを始めるまでの秒数 */
      textDelay: { value: 1, min: 0, max: 20, step: 0.05 },
      /** 文字ごとのフェードインの開始の間隔（秒） */
      charInterval: { value: 0.2, min: 0, max: 1, step: 0.01 },
      /** 1 文字がフェードインする時間（秒） */
      charFade: { value: 1, min: 0.05, max: 3, step: 0.05 },
      /** 1 文字のフェードインの進み方 */
      charEase: { value: "sine.out", options: EASES },
      /** 全部の文字が出てから、フェードアウトを始めるまでの秒数 */
      hold: { value: 2, min: 0, max: 5, step: 0.1 },
      /** 全体がフェードアウトする時間（秒） */
      fadeOut: { value: 0.6, min: 0.05, max: 3, step: 0.05 },
    });
  const { duration, lineEase, trail, lineFadeDelay, lineFade } = line;

  const greeting = GREETINGS[index];
  const glyphCount = [...greeting.text].filter((char) => char !== " ").length;

  // 線の進み具合は言語ごとに作り直す（文字の数が変わるため）
  const progress = useMemo(
    () => ({
      head: { value: 0 },
      glyphLineFade: createProgresses(glyphCount),
    }),
    [glyphCount],
  );

  // 文字の位置を測って線に渡す。フォントの読み込みや画面の大きさで位置が変わるので、そのたびに測り直す
  useLayoutEffect(() => {
    const root = container.current;
    const h1 = heading.current;
    if (!root || !h1) {
      return;
    }
    const measure = () => {
      const origin = root.getBoundingClientRect();
      const fontSize = Number.parseFloat(getComputedStyle(h1).fontSize);
      const glyphs = [...h1.querySelectorAll("[data-char]")].map(
        (span): GlyphLayout => {
          const rect = span.getBoundingClientRect();
          return {
            char: span.textContent ?? "",
            left: rect.left - origin.left,
            centerY: rect.top + rect.height / 2 - origin.top,
            fontSize,
          };
        },
      );
      setGreeting({ index, script: greeting.script, glyphs, progress });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(h1);
    return () => observer.disconnect();
  }, [index, greeting.script, progress, setGreeting]);

  useGSAP(
    () => {
      const tl = gsap.timeline({
        // 線が抜けきり、文字が消えきったら次の言語へ
        onComplete: () => setIndex((i) => (i + 1) % GREETINGS.length),
      });
      // 1. 線。先端が線の終わりを過ぎ、尾まで画面の外へ抜けるところ（1 + trail）まで進める
      tl.to(
        progress.head,
        {
          value: 1 + trail,
          duration: duration * (1 + trail),
          ease: lineEase,
        },
        0,
      );
      // 2. 文字のフェードインと、その文字の上の線を消す
      tl.to(
        "[data-char]",
        {
          opacity: 1,
          duration: charFade,
          stagger: charInterval,
          ease: charEase,
        },
        textDelay,
      );
      tl.to(
        progress.glyphLineFade,
        {
          value: 1,
          duration: lineFade,
          stagger: charInterval,
          ease: "none",
        },
        textDelay + charFade + lineFadeDelay,
      );
      // 3. 全部の文字が出て hold 秒たったら全体をフェードアウト
      const textEnd = textDelay + (glyphCount - 1) * charInterval + charFade;
      tl.to(
        "[data-greeting]",
        { opacity: 0, duration: fadeOut, ease: "power1.in" },
        textEnd + hold,
      );
    },
    {
      scope: container,
      // leva の値が変わったときも、今の言語の最初からやり直す
      dependencies: [
        index,
        progress,
        glyphCount,
        textDelay,
        charInterval,
        charFade,
        charEase,
        hold,
        fadeOut,
        duration,
        lineEase,
        trail,
        lineFadeDelay,
        lineFade,
      ],
      revertOnUpdate: true,
    },
  );

  return (
    <div
      ref={container}
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      <h1
        key={index}
        ref={heading}
        data-greeting
        lang={greeting.lang}
        className={`whitespace-pre font-light tracking-tighter text-[min(14vw,9rem)] leading-none ${greeting.font}`}
      >
        {[...greeting.text].map((char, i) =>
          char === " " ? (
            " "
          ) : (
            // biome-ignore lint/suspicious/noArrayIndexKey: 同じ文字が 2 回出るので文字では key が重なる。固定の文字列なので位置でよい
            <span key={i} data-char className="opacity-0">
              {char}
            </span>
          ),
        )}
      </h1>
    </div>
  );
};
