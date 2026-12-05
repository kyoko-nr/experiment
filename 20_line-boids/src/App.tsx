import { Text } from "./app/Text";
import { useLineControls } from "./three/line/useLineControls";
import { Scene } from "./three/Scene";

export const App = () => {
  // 線の値は、線（Scene）とタイムライン（Text）の両方で使う
  const line = useLineControls();

  return (
    <main className="relative h-dvh overflow-hidden bg-neutral-950 text-neutral-50">
      <Scene line={line} />
      <Text line={line} />
    </main>
  );
};
