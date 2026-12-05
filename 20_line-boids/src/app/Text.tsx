import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useControls } from "leva";
import { useRef, useState } from "react";

gsap.registerPlugin(useGSAP);

/**
 * 順番に表示する「こんにちは！」（日本語・英語・韓国語・スペイン語・中国語・フランス語）。
 * font は style.css の @theme で決めた言語ごとの serif 体。lang は同じ漢字を言語に合った字形で出すために付ける
 */
const GREETINGS = [
  { text: "こんにちは！", lang: "ja", font: "font-ja" },
  { text: "Hello!", lang: "en", font: "font-latin" },
  { text: "안녕하세요!", lang: "ko", font: "font-ko" },
  { text: "¡Hola!", lang: "es", font: "font-latin" },
  { text: "你好！", lang: "zh-Hans", font: "font-zh" },
  { text: "Bonjour !", lang: "fr", font: "font-latin" },
];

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
 * 文字の演出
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

  const greeting = GREETINGS[index];

  useGSAP(
    () => {
      const tl = gsap.timeline({
        // 消えきったら次の言語へ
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
      <h1
        key={index}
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
