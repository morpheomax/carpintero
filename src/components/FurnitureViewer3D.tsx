import { ContactShadows, Edges, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, useState, type ComponentRef, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import { assemblySteps, boundsOf, cutSize, explodeOffsets, HARDWARE_ROLES, stepOf, type AssemblyPart, type Movable, type PartRole } from '../lib/assembly';
import type { FurniturePreset } from '../lib/furnitureCatalog';
import { defaultMaterials } from '../lib/materials';
import { formatNumber } from '../lib/units';

const colors: Record<PartRole, string> = {
  side: '#d2a771',
  top: '#c08a50',
  bottom: '#d3ab77',
  shelf: '#dcb784',
  'fixed-shelf': '#cfa56f',
  divider: '#d0a36c',
  rail: '#c79a63',
  plinth: '#a77a4a',
  back: '#eadcc3',
  door: '#a46d3e',
  'drawer-front': '#9c663a',
  'drawer-side': '#e2c79c',
  'drawer-inner': '#dcc093',
  'drawer-bottom': '#efe3cc',
  support: '#b8844f',
  slide: '#a9adb3',
  handle: '#2f2a25',
  rod: '#b8bcc2',
  leg: '#4f3a26',
};

type Vec = { x: number; y: number; z: number };

export default function FurnitureViewer3D({ preset }: { preset: FurniturePreset }) {
  const { parts, movables } = preset.assembly;
  const bounds = useMemo(() => boundsOf(parts), [parts]);
  const center = useMemo(() => ({ x: bounds.x + bounds.w / 2, y: bounds.y + bounds.h / 2, z: bounds.z + bounds.d / 2 }), [bounds]);
  const offsets = useMemo(() => explodeOffsets(preset.assembly), [preset.assembly]);
  const scale = 1.55 / Math.max(bounds.w, bounds.h, bounds.d);
  const presentSteps = useMemo(() => assemblySteps.map((step, index) => ({ ...step, index })).filter((step) => parts.some((p) => stepOf(p.role) === step.index)), [parts]);
  const lastStep = presentSteps[presentSteps.length - 1]?.index ?? 0;

  const [open, setOpen] = useState<Set<string>>(new Set());
  const [exploded, setExploded] = useState(false);
  const [spread, setSpread] = useState(1);
  const [step, setStep] = useState<number>(lastStep);
  const [hovered, setHovered] = useState<AssemblyPart | null>(null);
  const explodeRef = useRef(0);
  const controls = useRef<ComponentRef<typeof OrbitControls> | null>(null);

  const anyOpen = open.size > 0;
  const stepping = step !== lastStep;

  function toggle(id: string) {
    if (exploded) return;
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setExploded(false);
    setOpen(anyOpen ? new Set() : new Set(movables.map((m) => m.id)));
  }

  function toggleExplode() {
    setOpen(new Set());
    setExploded((value) => !value);
  }

  const visible = (part: AssemblyPart) => stepOf(part.role) <= step;
  const current = (part: AssemblyPart) => stepping && stepOf(part.role) === step;
  const staticParts = parts.filter((p) => !p.group);

  return (
    <div className="viewer3d">
      <div className="viewer3d__toolbar" role="toolbar" aria-label="Controles de la maqueta 3D">
        <button type="button" className={`chip${anyOpen ? ' is-active' : ''}`} onClick={toggleAll} disabled={!movables.length} aria-pressed={anyOpen}>
          {anyOpen ? 'Cerrar todo' : 'Abrir puertas y cajones'}
        </button>
        <button type="button" className={`chip${exploded ? ' is-active' : ''}`} onClick={toggleExplode} aria-pressed={exploded}>
          {exploded ? 'Ver armado' : 'Ver despiece'}
        </button>
        {exploded && (
          <label className="viewer3d__range">
            Separación
            <input type="range" min={0.3} max={1.8} step={0.05} value={spread} onChange={(event) => setSpread(Number(event.target.value))} />
          </label>
        )}
        <button type="button" className="chip" onClick={() => controls.current?.reset()}>
          Centrar vista
        </button>
      </div>

      <div className="viewer3d__steps" role="group" aria-label="Armado paso a paso">
        <span>Armado:</span>
        {presentSteps.map((s, i) => (
          <button key={s.label} type="button" className={`chip chip--xs${step === s.index ? ' is-active' : ''}`} onClick={() => setStep(s.index)} aria-pressed={step === s.index}>
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      <div className="viewer3d__canvas">
        <Canvas camera={{ position: [2.2, 1.4, 3.4], fov: 38 }} dpr={[1, 2]} shadows={false} resize={{ scroll: false, debounce: { scroll: 0, resize: 120 } }} onPointerMissed={() => setHovered(null)}>
          <color attach="background" args={['#f1e8da']} />
          <ambientLight intensity={0.85} />
          <directionalLight position={[3, 5, 4]} intensity={1.1} />
          <directionalLight position={[-4, 2, -3]} intensity={0.35} />
          <ExplodeDriver target={exploded ? spread : 0} value={explodeRef} />
          <group scale={scale}>
            {staticParts.map((part) =>
              visible(part) ? (
                <PartMesh
                  key={part.id}
                  part={part}
                  origin={center}
                  offset={offsets.get(part.id)!}
                  explode={explodeRef}
                  dim={stepping && !current(part)}
                  highlight={hovered?.id === part.id || current(part)}
                  onHover={setHovered}
                />
              ) : null,
            )}
            {movables.map((movable) => (
              <MovableGroup key={movable.id} movable={movable} open={open.has(movable.id)} origin={center}>
                {(pivot) =>
                  parts
                    .filter((p) => p.group === movable.id && visible(p))
                    .map((part) => (
                      <PartMesh
                        key={part.id}
                        part={part}
                        origin={pivot}
                        offset={offsets.get(part.id)!}
                        explode={explodeRef}
                        dim={stepping && !current(part)}
                        highlight={hovered?.group === movable.id || current(part)}
                        onHover={setHovered}
                        onClick={() => toggle(movable.id)}
                      />
                    ))
                }
              </MovableGroup>
            ))}
          </group>
          <ContactShadows position={[0, -(bounds.h * scale) / 2 - 0.002, 0]} opacity={0.32} scale={6} blur={2.4} far={2} />
          <OrbitControls ref={controls} makeDefault target={[0, -0.12, 0]} enablePan enableZoom minDistance={0.8} maxDistance={10} />
        </Canvas>
        <PartInfo part={hovered} />
      </div>
      <p className="viewer3d__hint">Arrastra para rotar · rueda o pellizco para acercar · clic derecho o dos dedos para desplazar · clic en una puerta o cajón para abrirlo.</p>
    </div>
  );
}

function ExplodeDriver({ target, value }: { target: number; value: MutableRefObject<number> }) {
  useFrame((_, delta) => {
    value.current = THREE.MathUtils.damp(value.current, target, 6, delta);
  });
  return null;
}

/** Grupo móvil: la puerta gira sobre sus bisagras, el cajón se desliza sobre sus correderas. */
function MovableGroup({ movable, open, origin, children }: { movable: Movable; open: boolean; origin: Vec; children: (pivot: Vec) => ReactNode }) {
  const inner = useRef<THREE.Group>(null);
  const pivot: Vec = movable.kind === 'door' ? { x: movable.pivot.x, y: origin.y, z: movable.pivot.z } : origin;

  useFrame((_, delta) => {
    const g = inner.current;
    if (!g) return;
    if (movable.kind === 'door') g.rotation.y = THREE.MathUtils.damp(g.rotation.y, open ? movable.angle : 0, 7, delta);
    else g.position.z = THREE.MathUtils.damp(g.position.z, open ? movable.travel : 0, 7, delta);
  });

  return (
    <group position={[pivot.x - origin.x, pivot.y - origin.y, pivot.z - origin.z]}>
      <group ref={inner}>{children(pivot)}</group>
    </group>
  );
}

type PartProps = {
  part: AssemblyPart;
  origin: Vec;
  offset: Vec;
  explode: MutableRefObject<number>;
  dim: boolean;
  highlight: boolean;
  onHover: (part: AssemblyPart | null) => void;
  onClick?: () => void;
};

function PartMesh({ part, origin, offset, explode, dim, highlight, onHover, onClick }: PartProps) {
  const ref = useRef<THREE.Mesh>(null);
  const base = useMemo(() => new THREE.Vector3(part.x + part.w / 2 - origin.x, part.y + part.h / 2 - origin.y, part.z + part.d / 2 - origin.z), [part, origin]);
  const geometry = useMemo(() => (part.wedge ? wedgeGeometry(part) : null), [part]);
  const hardware = HARDWARE_ROLES.includes(part.role);

  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const e = explode.current;
    mesh.position.set(base.x + offset.x * e, base.y + offset.y * e, base.z + offset.z * e);
  });

  const over = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onHover(part);
    if (onClick) document.body.style.cursor = 'pointer';
  };
  const out = () => {
    onHover(null);
    document.body.style.cursor = '';
  };

  return (
    <mesh
      ref={ref}
      position={base}
      geometry={geometry ?? undefined}
      onPointerOver={over}
      onPointerOut={out}
      onClick={
        onClick
          ? (event) => {
              event.stopPropagation();
              onClick();
            }
          : undefined
      }
    >
      {!geometry && <boxGeometry args={[part.w, part.h, part.d]} />}
      <meshStandardMaterial
        color={colors[part.role]}
        roughness={hardware ? 0.35 : 0.68}
        metalness={part.role === 'slide' || part.role === 'rod' ? 0.6 : 0}
        emissive={highlight ? '#ffb45c' : '#000000'}
        emissiveIntensity={highlight ? 0.28 : 0}
        transparent={dim}
        opacity={dim ? 0.28 : 1}
        depthWrite={!dim}
      />
      {!hardware && !dim && <Edges color="#4a3826" threshold={20} />}
    </mesh>
  );
}

function wedgeGeometry(part: AssemblyPart): THREE.BufferGeometry {
  const w = part.w / 2;
  const h = part.h / 2;
  const points: Record<string, Array<[number, number]>> = {
    tr: [[-w, h], [w, h], [w, -h]],
    tl: [[-w, h], [w, h], [-w, -h]],
    br: [[w, h], [w, -h], [-w, -h]],
    bl: [[-w, h], [-w, -h], [w, -h]],
  };
  const shape = new THREE.Shape(points[part.wedge!.corner].map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: part.d, bevelEnabled: false });
  geometry.translate(0, 0, -part.d / 2);
  return geometry;
}

function PartInfo({ part }: { part: AssemblyPart | null }) {
  if (!part) return null;
  const size = cutSize(part);
  const material = defaultMaterials.find((m) => m.id === part.material)?.name;
  return (
    <div className="viewer3d__info" role="status">
      <strong>{part.name}</strong>
      <span>
        {size ? `${formatNumber(size.length)} x ${formatNumber(size.width)} mm · ${material}` : 'Herraje (no se corta)'}
        {part.cutShare && part.cutShare < 1 ? ' · se obtiene cortando el cuadrado en diagonal' : ''}
      </span>
    </div>
  );
}
