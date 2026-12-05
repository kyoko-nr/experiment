import { Canvas } from "@react-three/fiber";
import { WebGPURenderer } from "three/webgpu";
import { StreamLines } from "./line/StreamLines";
import type { LineParams } from "./line/useLineControls";

interface SceneProps {
  /** leva で調整した線の値 */
  line: LineParams;
}

/**
 * three.js の canvas。WebGPU で描く（使えないブラウザでは WebGPURenderer が WebGL2 に切り替える）。
 */
export const Scene = ({ line }: SceneProps) => {
  return (
    <Canvas
      camera={{ position: [0, 0, 20], fov: 45, near: 0.1, far: 200 }}
      gl={async ({ canvas }) => {
        if (!(canvas instanceof HTMLCanvasElement)) {
          throw new Error("OffscreenCanvas には対応していない");
        }
        const renderer = new WebGPURenderer({ canvas, antialias: true });
        await renderer.init();
        return renderer;
      }}
    >
      <StreamLines params={line} />
    </Canvas>
  );
};
