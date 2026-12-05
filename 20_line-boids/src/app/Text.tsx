import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useControls } from "leva";
import { useRef, useState } from "react";

gsap.registerPlugin(useGSAP);

/** 順番に表示する「こんにちは！」（日本語・英語・韓国語・スペイン語・中国語・フランス語） */
const GREETINGS = [
  "こんにちは！",
  "Hello!",
  "안녕하세요!",
  "¡Hola!",
  "你好！",
  "Bonjour !",
];

/** leva で選べるイージング */
const EASES = [
  "none",
  "power1.out",
  "power2.out",
  "power3.out",
  "power1.inOut",
  "power2.inOut",
  "sine.out",
  "expo.out",
];

/**
 * 画面の真ん中に「こんにちは！」を 1 文字ずつフェードインさせる。
 * 全部出たら少し表示してからフェードアウトし、次の言語に切り替える。最後の次は最初に戻る。
 */
export const Text = () => {
  const container = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const { charInterval, charFade, charEase, hold, fadeOut } = useControls(
    "Text",
    {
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
    },
  );

  useGSAP(
    () => {
      const tl = gsap.timeline({
        // 消えきったら次の言語へ。index が変わるとこのタイムラインは片付けられ、次の言語で作り直される
        onComplete: () => setIndex((i) => (i + 1) % GREETINGS.length),
      });
      tl.to("[data-char]", {
        opacity: 1,
        duration: charFade,
        stagger: charInterval,
        ease: charEase,
      });
      tl.to(
        "[data-greeting]",
        { opacity: 0, duration: fadeOut, ease: "power1.in" },
        `+=${hold}`,
      );
    },
    {
      scope: container,
      // leva の値が変わったときも、今の言語の最初からやり直す
      dependencies: [index, charInterval, charFade, charEase, hold, fadeOut],
      revertOnUpdate: true,
    },
  );

  return (
    <div
      ref={container}
      className="pointer-events-none absolute inset-0 flex items-center justify-center"
    >
      {/* 言語ごとに要素を作り直し、前の言語で付いた opacity を残さない */}
      <h1
        key={index}
        data-greeting
        className="whitespace-pre font-bold text-[min(14vw,9rem)] leading-none"
      >
        {[...GREETINGS[index]].map((char, i) =>
          char === " " ? (
            " "
          ) : (
            // 文字列は固定で並びが変わらないので、位置を key にしてよい
            // biome-ignore lint/suspicious/noArrayIndexKey: 固定の文字列を分けたもの
            <span key={i} data-char className="opacity-0">
              {char}
            </span>
          ),
        )}
      </h1>
    </div>
  );
};
