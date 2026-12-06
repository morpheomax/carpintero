import { boundsOf, type AssemblyPart, type PartRole } from '../lib/assembly';
import type { FurniturePreset } from '../lib/furnitureCatalog';
import { formatNumber } from '../lib/units';

const fills: Partial<Record<PartRole, string>> = {
  back: '#efe4d2',
  side: '#dcbf93',
  top: '#c99d66',
  bottom: '#d7b688',
  shelf: '#d7b688',
  'fixed-shelf': '#cfae7f',
  divider: '#d2b386',
  rail: '#c8a271',
  plinth: '#b48a5a',
  support: '#c08f57',
  leg: '#6f5133',
  door: '#b98552',
  'drawer-front': '#b07a49',
  handle: '#3b2d1f',
  rod: '#8d8f94',
};

/** Vista frontal acotada, generada desde el ensamble (mismas piezas que el 3D y la lista de cortes). */
export default function FurnitureElevation({ preset }: { preset: FurniturePreset }) {
  // Solo lo visible desde el frente: se omiten cajas de cajón y correderas (quedan tras el frente).
  const hidden: PartRole[] = ['drawer-side', 'drawer-inner', 'drawer-bottom', 'slide'];
  const parts = preset.assembly.parts.filter((p) => !hidden.includes(p.role)).sort((a, b) => a.z + a.d - (b.z + b.d));
  const box = boundsOf(parts);
  const W = box.w;
  const H = box.h;
  const span = Math.max(W, H);
  const m = span * 0.18;
  const font = span * 0.06;
  const toX = (x: number) => x - box.x;
  const toY = (y: number, h: number) => H - (y - box.y) - h;

  return (
    <svg className="elevation" viewBox={`${-m * 0.4} ${-m * 0.4} ${W + m * 1.4} ${H + m * 1.25}`} role="img" aria-label={`Vista frontal de ${preset.name}: ${Math.round(W)} x ${Math.round(H)} mm`}>
      {parts.map((part) => (
        <Shape key={part.id} part={part} x={toX(part.x)} y={toY(part.y, part.h)} />
      ))}
      <g className="elevation-dim">
        <line x1={0} y1={H + m * 0.45} x2={W} y2={H + m * 0.45} />
        <line x1={0} y1={H + m * 0.3} x2={0} y2={H + m * 0.6} />
        <line x1={W} y1={H + m * 0.3} x2={W} y2={H + m * 0.6} />
        <text x={W / 2} y={H + m * 0.45 + font * 1.15} fontSize={font} textAnchor="middle">
          {formatNumber(Math.round(W) / 10)} cm
        </text>
        <line x1={W + m * 0.45} y1={0} x2={W + m * 0.45} y2={H} />
        <line x1={W + m * 0.3} y1={0} x2={W + m * 0.6} y2={0} />
        <line x1={W + m * 0.3} y1={H} x2={W + m * 0.6} y2={H} />
        <text x={W + m * 0.45 + font * 0.4} y={H / 2} fontSize={font} textAnchor="middle" transform={`rotate(90 ${W + m * 0.45 + font * 0.4} ${H / 2})`}>
          {formatNumber(Math.round(H) / 10)} cm
        </text>
      </g>
    </svg>
  );
}

function Shape({ part, x, y }: { part: AssemblyPart; x: number; y: number }) {
  const fill = fills[part.role] ?? '#d2b386';
  const stroke = part.role === 'handle' ? 'none' : '#4a3a28';
  if (part.wedge) {
    const { w, h } = part;
    const pts = {
      tr: `${x},${y} ${x + w},${y} ${x + w},${y + h}`,
      tl: `${x},${y} ${x + w},${y} ${x},${y + h}`,
      br: `${x + w},${y} ${x + w},${y + h} ${x},${y + h}`,
      bl: `${x},${y} ${x},${y + h} ${x + w},${y + h}`,
    }[part.wedge.corner];
    return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={1} vectorEffect="non-scaling-stroke" />;
  }
  return (
    <rect
      x={x}
      y={y}
      width={part.w}
      height={part.h}
      rx={part.role === 'handle' || part.role === 'rod' ? Math.min(part.w, part.h) / 2 : 0}
      fill={fill}
      stroke={stroke}
      strokeWidth={1}
      vectorEffect="non-scaling-stroke"
    />
  );
}
