import { Text } from "./app/Text";
import { Scene } from "./three/Scene";

export const App = () => {
  return (
    <main className="relative h-dvh overflow-hidden bg-neutral-950 text-neutral-50">
      <Scene />
      <Text />
    </main>
  );
};
