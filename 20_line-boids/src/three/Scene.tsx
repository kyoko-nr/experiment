import { Canvas } from "@react-three/fiber";

/**
 * three.js の canvas。今は何も置いていない（線と boids を後で置く）。
 */
export const Scene = () => {
  return <Canvas camera={{ position: [0, 0, 5] }} />;
};
