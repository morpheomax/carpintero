import { Html, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import type { BoardLayout } from '../lib/cuttingOptimizer';
import { formatNumber } from '../lib/units';

type Props = {
  board: BoardLayout;
};

/** Vista 3D de una plancha con sus piezas en relieve. El largo va en el eje X. */
export default function BoardPreview3D({ board }: Props) {
  const scale = 3.6 / board.length;
  const L = board.length * scale;
  const W = board.width * scale;
  const thick = Math.max(board.thickness, 3) * scale * 2.2;
  const showLabels = board.pieces.length <= 40;

  return (
    <Canvas camera={{ position: [0, 3.2, 2.9], fov: 42 }} dpr={[1, 2]} frameloop="demand" resize={{ scroll: false, debounce: { scroll: 0, resize: 120 } }}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 5, 3]} intensity={1.1} />
      <mesh position={[0, -thick / 2, 0]}>
        <boxGeometry args={[L, thick, W]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.8} />
      </mesh>
      {board.pieces.map((piece) => {
        const w = piece.sizeX * scale;
        const d = piece.sizeY * scale;
        const x = piece.x * scale - L / 2 + w / 2;
        const z = piece.y * scale - W / 2 + d / 2;
        return (
          <group key={piece.instanceId} position={[x, thick * 0.55, z]}>
            <mesh>
              <boxGeometry args={[w, thick * 1.1, d]} />
              <meshStandardMaterial color={piece.color} roughness={0.6} />
            </mesh>
            {showLabels && Math.min(w, d) > 0.12 && (
              <Html position={[0, thick * 0.7, 0]} center className="label-3d" distanceFactor={5}>
                <strong>#{piece.label}</strong>
                <span>
                  {formatNumber(piece.sizeX)} x {formatNumber(piece.sizeY)}
                </span>
              </Html>
            )}
          </group>
        );
      })}
      <OrbitControls enablePan={false} minDistance={2} maxDistance={8} maxPolarAngle={Math.PI / 2.1} />
    </Canvas>
  );
}
