import type { BoardLayout, PlacedPiece } from '../lib/cuttingOptimizer';
import { formatNumber } from '../lib/units';

type Props = {
  board: BoardLayout;
  /** Oculta cotas exteriores (miniaturas). */
  compact?: boolean;
  title?: string;
};

const CHAR = 0.6; // ancho medio de un carácter respecto al tamaño de fuente
const INK = '#2a231b';

/**
 * Plano de corte en SVG. Unidades del viewBox = milímetros reales.
 * El largo de la plancha se dibuja en horizontal.
 */
export default function BoardDiagram({ board, compact = false, title }: Props) {
  const L = board.length;
  const W = board.width;
  const margin = compact ? L * 0.01 : L * 0.06;
  const base = L * 0.02;
  const min = L * 0.0072;
  const hatchId = `hatch-${board.key}`;
  const label = title ?? `Plancha ${board.index}: ${formatNumber(L)} x ${formatNumber(W)} mm`;

  return (
    <svg
      className="board-diagram"
      viewBox={`${-margin} ${-margin} ${L + margin * 1.35} ${W + margin * 1.35}`}
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid meet"
    >
      <title>{label}</title>
      <defs>
        <pattern id={hatchId} width={L * 0.012} height={L * 0.012} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={L * 0.012} height={L * 0.012} fill="#f1ebe1" />
          <line x1="0" y1="0" x2="0" y2={L * 0.012} stroke="#d8ccb8" strokeWidth={L * 0.0025} />
        </pattern>
      </defs>

      <rect x={0} y={0} width={L} height={W} fill={`url(#${hatchId})`} stroke={INK} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />

      {board.edgeTrim > 0 && (
        <rect
          x={board.edgeTrim}
          y={board.edgeTrim}
          width={L - 2 * board.edgeTrim}
          height={W - 2 * board.edgeTrim}
          fill="none"
          stroke="#9b8b74"
          strokeDasharray="6 4"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      )}

      {board.pieces.map((piece) => (
        <PieceShape key={piece.instanceId} piece={piece} base={base} min={min} />
      ))}

      {!compact && (
        <>
          <Dimension x1={0} y1={-margin * 0.42} x2={L} y2={-margin * 0.42} text={`${formatNumber(L)} mm`} font={base * 1.05} />
          <Dimension x1={-margin * 0.42} y1={0} x2={-margin * 0.42} y2={W} text={`${formatNumber(W)} mm`} font={base * 1.05} vertical />
        </>
      )}
    </svg>
  );
}

function PieceShape({ piece, base, min }: { piece: PlacedPiece; base: number; min: number }) {
  const { x, y, sizeX: w, sizeY: h } = piece;
  const pad = Math.min(w, h) * 0.06;
  const textX = formatNumber(w);
  const textY = formatNumber(h);

  // Tamaño de fuente que cabe para cada cota.
  const fontX = Math.min(base, (w - 2 * pad) / (textX.length * CHAR + 1.2), (h - 2 * pad) * 0.3);
  const fontY = Math.min(base, (h - 2 * pad) / (textY.length * CHAR + 1.2), (w - 2 * pad) * 0.3);
  const showX = fontX >= min;
  const showY = fontY >= min;

  const nameText = piece.name;
  const tag = `#${piece.label}${piece.rotated ? ' ↻' : ''}`;
  const freeW = w - (showY ? fontY * 1.8 : 0) - 2 * pad;
  const freeH = h - (showX ? fontX * 1.8 : 0) - 2 * pad;
  const fontTag = Math.min(base * 1.15, freeW / (tag.length * CHAR + 0.5), freeH * 0.42);
  const fontName = Math.min(base * 0.85, freeW / (nameText.length * CHAR + 0.5), freeH * 0.26);
  const cx = x + w / 2 + (showY ? fontY * 0.9 : 0);
  const cy = y + h / 2 + (showX ? fontX * 0.9 : 0);
  const showName = fontName >= min && fontTag >= min;

  // Pieza muy angosta: cota combinada a lo largo del lado mayor.
  const combined = `${textX} x ${textY}`;
  const horizontalLong = w >= h;
  const fontCombined = Math.min(base * 0.9, (Math.max(w, h) - 2 * pad) / (combined.length * CHAR + 1), Math.min(w, h) * 0.55);
  const useCombined = (!showX || !showY) && fontCombined >= min * 0.8;

  return (
    <g className="cut-piece-svg">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill={piece.color}
        fillOpacity={0.88}
        stroke={INK}
        strokeWidth={1.2}
        vectorEffect="non-scaling-stroke"
      />
      {piece.grain && (
        <path
          d={`M ${x + w * 0.62} ${y + h - pad * 1.5} h ${w * 0.3}`}
          stroke={INK}
          strokeOpacity={0.35}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      )}

      {useCombined ? (
        <text
          x={x + w / 2}
          y={y + h / 2}
          fontSize={fontCombined}
          className="dim-text"
          textAnchor="middle"
          dominantBaseline="central"
          transform={horizontalLong ? undefined : `rotate(-90 ${x + w / 2} ${y + h / 2})`}
        >
          {`#${piece.label} · ${combined}`}
        </text>
      ) : (
        <>
          {showX && (
            <Dimension
              x1={x + pad}
              y1={y + pad + fontX * 1.3}
              x2={x + w - pad}
              y2={y + pad + fontX * 1.3}
              text={textX}
              font={fontX}
              inner
            />
          )}
          {showY && (
            <Dimension
              x1={x + pad + fontY * 1.3}
              y1={y + pad}
              x2={x + pad + fontY * 1.3}
              y2={y + h - pad}
              text={textY}
              font={fontY}
              vertical
              inner
            />
          )}
          {fontTag >= min && (
            <text x={cx} y={showName ? cy - fontName * 0.35 : cy} fontSize={fontTag} className="piece-tag" textAnchor="middle" dominantBaseline="central">
              {tag}
            </text>
          )}
          {showName && (
            <text x={cx} y={cy + fontTag * 0.75} fontSize={fontName} className="piece-name" textAnchor="middle" dominantBaseline="central">
              {nameText}
            </text>
          )}
        </>
      )}
    </g>
  );
}

type DimensionProps = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  text: string;
  font: number;
  vertical?: boolean;
  inner?: boolean;
};

/** Línea de cota con remates y texto centrado. */
function Dimension({ x1, y1, x2, y2, text, font, vertical = false, inner = false }: DimensionProps) {
  const tick = font * 0.45;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const textX = vertical ? x1 - font * 0.3 : midX;
  const textY = vertical ? midY : y1 - font * 0.3;

  return (
    <g className={inner ? 'dim dim--inner' : 'dim'}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
      {vertical ? (
        <>
          <line x1={x1 - tick} y1={y1} x2={x1 + tick} y2={y1} stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
          <line x1={x2 - tick} y1={y2} x2={x2 + tick} y2={y2} stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
        </>
      ) : (
        <>
          <line x1={x1} y1={y1 - tick} x2={x1} y2={y1 + tick} stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
          <line x1={x2} y1={y2 - tick} x2={x2} y2={y2 + tick} stroke={INK} strokeWidth={0.9} vectorEffect="non-scaling-stroke" />
        </>
      )}
      <text
        x={textX}
        y={textY}
        fontSize={font}
        className="dim-text"
        textAnchor="middle"
        transform={vertical ? `rotate(-90 ${textX} ${textY})` : undefined}
      >
        {text}
      </text>
    </g>
  );
}
