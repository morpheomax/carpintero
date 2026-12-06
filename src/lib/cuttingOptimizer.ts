import { DEFAULT_MATERIAL_ID, type Material } from './materials';

/**
 * Convención de medidas (mm):
 * - length (largo): medida que va en el sentido largo de la plancha / sentido de la veta.
 * - width (ancho): medida perpendicular.
 * En la plancha: x recorre el largo, y recorre el ancho.
 */
export type CutPiece = {
  id: string;
  name: string;
  length: number;
  width: number;
  quantity: number;
  color: string;
  materialId: string;
  /** true = la veta debe seguir el largo de la plancha: la pieza no se rota. */
  grain: boolean;
  /** Cantos con tapacanto en los lados largos (0, 1 o 2). */
  edgeLong: number;
  /** Cantos con tapacanto en los lados cortos (0, 1 o 2). */
  edgeShort: number;
};

export type PlacedPiece = {
  label: number;
  sourceId: string;
  instanceId: string;
  name: string;
  /** Posición y tamaño ocupado sobre la plancha (mm). */
  x: number;
  y: number;
  sizeX: number;
  sizeY: number;
  /** Medidas nominales de la pieza. */
  length: number;
  width: number;
  rotated: boolean;
  grain: boolean;
  color: string;
  edgeLong: number;
  edgeShort: number;
};

export type BoardLayout = {
  key: string;
  /** Número correlativo global de plancha (1..n). */
  index: number;
  /** Número de plancha dentro de su material (1..n). */
  materialIndex: number;
  materialId: string;
  materialName: string;
  thickness: number;
  length: number;
  width: number;
  kerf: number;
  edgeTrim: number;
  pieces: PlacedPiece[];
  usedArea: number;
  wasteArea: number;
  usage: number;
};

export type UnplacedPiece = {
  sourceId: string;
  label: number;
  name: string;
  length: number;
  width: number;
  quantity: number;
  reason: string;
};

export type MaterialTotals = {
  materialId: string;
  materialName: string;
  boards: number;
  pieces: number;
  usedArea: number;
  totalArea: number;
  edgeMeters: number;
};

export type OptimizeResult = {
  boards: BoardLayout[];
  unplaced: UnplacedPiece[];
  warnings: string[];
  totals: {
    boards: number;
    pieces: number;
    usedArea: number;
    totalArea: number;
    usage: number;
    edgeMeters: number;
    byMaterial: MaterialTotals[];
  };
};

type FreeRect = { x: number; y: number; w: number; h: number };

type Item = {
  piece: CutPiece;
  label: number;
  instanceId: string;
};

type WorkBoard = {
  placed: PlacedPiece[];
  free: FreeRect[];
  used: number;
};

type FitHeuristic = 'bssf' | 'baf' | 'blsf';
type SplitRule = 'sas' | 'las' | 'maxarea';
type BoardChoice = 'first' | 'best';
type SortKey = 'long' | 'area' | 'perimeter' | 'width' | 'length';

const MAX_QUANTITY = 500;
const EPS = 1e-6;

export function isValidMeasure(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/** Metros lineales de tapacanto de una pieza (una unidad). */
export function edgeMetersFor(piece: Pick<CutPiece, 'length' | 'width' | 'edgeLong' | 'edgeShort'>): number {
  const long = Math.max(piece.length, piece.width);
  const short = Math.min(piece.length, piece.width);
  return (clampEdge(piece.edgeLong) * long + clampEdge(piece.edgeShort) * short) / 1000;
}

function clampEdge(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(2, Math.round(value)));
}

export function optimizeCuts(pieces: CutPiece[], materials: Material[]): OptimizeResult {
  const warnings: string[] = [];
  const unplaced: UnplacedPiece[] = [];
  const groups = new Map<string, Item[]>();
  const fallbackMaterial = materials.find((m) => m.id === DEFAULT_MATERIAL_ID) ?? materials[0];

  pieces.forEach((piece, index) => {
    const label = index + 1;
    const name = piece.name.trim() || `Pieza ${label}`;

    if (!isValidMeasure(piece.length) || !isValidMeasure(piece.width)) {
      warnings.push(`#${label} ${name}: largo y ancho deben ser mayores a 0 mm. Se omitió del cálculo.`);
      return;
    }
    const quantity = Math.floor(piece.quantity);
    if (!Number.isFinite(quantity) || quantity < 1) {
      warnings.push(`#${label} ${name}: la cantidad debe ser 1 o más. Se omitió del cálculo.`);
      return;
    }
    if (quantity > MAX_QUANTITY) {
      warnings.push(`#${label} ${name}: cantidad limitada a ${MAX_QUANTITY} unidades.`);
    }

    let materialId = piece.materialId;
    if (!materials.some((m) => m.id === materialId)) {
      if (!fallbackMaterial) return;
      warnings.push(`#${label} ${name}: material no encontrado, se usó ${fallbackMaterial.name}.`);
      materialId = fallbackMaterial.id;
    }

    const normalized: CutPiece = { ...piece, name, materialId, quantity: Math.min(quantity, MAX_QUANTITY) };
    const list = groups.get(materialId) ?? [];
    for (let n = 0; n < normalized.quantity; n += 1) {
      list.push({ piece: normalized, label, instanceId: `${piece.id}-${n + 1}` });
    }
    groups.set(materialId, list);
  });

  const boards: BoardLayout[] = [];
  const byMaterial: MaterialTotals[] = [];

  for (const material of materials) {
    const items = groups.get(material.id);
    if (!items?.length) continue;

    const usableLength = material.boardLength - 2 * material.edgeTrim;
    const usableWidth = material.boardWidth - 2 * material.edgeTrim;
    if (!isValidMeasure(usableLength) || !isValidMeasure(usableWidth) || material.kerf < 0) {
      warnings.push(`${material.name}: la plancha o el refilado no son válidos (área útil ${Math.round(usableLength)} x ${Math.round(usableWidth)} mm).`);
      continue;
    }

    // Separar piezas que no caben en ninguna orientación permitida.
    const fitting: Item[] = [];
    const rejected = new Map<string, UnplacedPiece>();
    for (const item of items) {
      const { piece } = item;
      const fitsNormal = piece.length <= usableLength + EPS && piece.width <= usableWidth + EPS;
      const fitsRotated = piece.width <= usableLength + EPS && piece.length <= usableWidth + EPS;
      if (fitsNormal || (!piece.grain && fitsRotated)) {
        fitting.push(item);
        continue;
      }
      const existing = rejected.get(piece.id);
      if (existing) {
        existing.quantity += 1;
        continue;
      }
      const reason = fitsRotated && piece.grain
        ? `Solo cabe girada, pero tiene la veta bloqueada. Área útil: ${fmt(usableLength)} x ${fmt(usableWidth)} mm.`
        : `Supera el área útil de la plancha (${fmt(usableLength)} x ${fmt(usableWidth)} mm, con refilado de ${fmt(material.edgeTrim)} mm).`;
      rejected.set(piece.id, {
        sourceId: piece.id,
        label: item.label,
        name: piece.name,
        length: piece.length,
        width: piece.width,
        quantity: 1,
        reason,
      });
    }
    unplaced.push(...rejected.values());
    if (!fitting.length) continue;

    const packed = packBest(fitting, material, usableLength, usableWidth);
    const boardArea = material.boardLength * material.boardWidth;
    let materialIndex = 0;
    let edgeMeters = 0;
    let usedArea = 0;

    for (const work of packed) {
      materialIndex += 1;
      const used = work.placed.reduce((sum, p) => sum + p.length * p.width, 0);
      usedArea += used;
      edgeMeters += work.placed.reduce((sum, p) => sum + edgeMetersFor(p), 0);
      boards.push({
        key: `${material.id}-${materialIndex}`,
        index: 0,
        materialIndex,
        materialId: material.id,
        materialName: material.name,
        thickness: material.thickness,
        length: material.boardLength,
        width: material.boardWidth,
        kerf: material.kerf,
        edgeTrim: material.edgeTrim,
        pieces: [...work.placed].sort((a, b) => a.label - b.label || a.x - b.x || a.y - b.y),
        usedArea: used,
        wasteArea: boardArea - used,
        usage: used / boardArea,
      });
    }

    byMaterial.push({
      materialId: material.id,
      materialName: material.name,
      boards: packed.length,
      pieces: fitting.length,
      usedArea,
      totalArea: boardArea * packed.length,
      edgeMeters,
    });
  }

  boards.forEach((board, i) => {
    board.index = i + 1;
  });

  const totalArea = byMaterial.reduce((sum, m) => sum + m.totalArea, 0);
  const usedArea = byMaterial.reduce((sum, m) => sum + m.usedArea, 0);

  return {
    boards,
    unplaced,
    warnings,
    totals: {
      boards: boards.length,
      pieces: byMaterial.reduce((sum, m) => sum + m.pieces, 0),
      usedArea,
      totalArea,
      usage: totalArea ? usedArea / totalArea : 0,
      edgeMeters: byMaterial.reduce((sum, m) => sum + m.edgeMeters, 0),
      byMaterial,
    },
  };
}

function fmt(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * Ejecuta varias combinaciones de orden + heurística + regla de división y
 * conserva la de menos planchas; en empate, la que deja la última plancha más libre
 * (el material sobrante queda concentrado en un retazo reutilizable).
 */
function packBest(items: Item[], material: Material, usableLength: number, usableWidth: number): WorkBoard[] {
  const sorts: SortKey[] = ['long', 'area', 'perimeter', 'length', 'width'];
  const fits: FitHeuristic[] = ['bssf', 'baf', 'blsf'];
  const splits: SplitRule[] = ['sas', 'las', 'maxarea'];
  const choices: BoardChoice[] = ['first', 'best'];

  let best: WorkBoard[] | null = null;
  let bestScore = Infinity;

  for (const sortKey of sorts) {
    const ordered = sortItems(items, sortKey);
    for (const fit of fits) {
      for (const split of splits) {
        for (const choice of choices) {
          const result = pack(ordered, material, usableLength, usableWidth, fit, split, choice);
          const last = result[result.length - 1];
          const score = result.length * 1e12 + (last ? last.used : 0);
          if (score < bestScore) {
            bestScore = score;
            best = result;
          }
        }
      }
    }
  }

  return best ?? [];
}

function sortItems(items: Item[], key: SortKey): Item[] {
  const value = (item: Item): number[] => {
    const { length, width } = item.piece;
    const long = Math.max(length, width);
    const short = Math.min(length, width);
    switch (key) {
      case 'area':
        return [length * width, long];
      case 'perimeter':
        return [long + short, long];
      case 'length':
        return [length, width];
      case 'width':
        return [width, length];
      default:
        return [long, short];
    }
  };
  return [...items].sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    return vb[0] - va[0] || vb[1] - va[1] || a.label - b.label;
  });
}

function pack(
  items: Item[],
  material: Material,
  usableLength: number,
  usableWidth: number,
  fit: FitHeuristic,
  split: SplitRule,
  choice: BoardChoice,
): WorkBoard[] {
  const boards: WorkBoard[] = [];
  const origin = material.edgeTrim;
  const newBoard = (): WorkBoard => ({ placed: [], free: [{ x: origin, y: origin, w: usableLength, h: usableWidth }], used: 0 });

  for (const item of items) {
    let target: { board: WorkBoard; candidate: Candidate } | null = null;

    for (const board of boards) {
      const candidate = findCandidate(board.free, item.piece, fit);
      if (!candidate) continue;
      if (choice === 'first') {
        target = { board, candidate };
        break;
      }
      if (!target || candidate.score < target.candidate.score) target = { board, candidate };
    }

    if (!target) {
      const board = newBoard();
      const candidate = findCandidate(board.free, item.piece, fit);
      // Ya se validó que la pieza cabe en el área útil; si no, se descarta por seguridad.
      if (!candidate) continue;
      boards.push(board);
      target = { board, candidate };
    }

    place(target.board, target.candidate, item, material.kerf, split);
  }

  return boards;
}

type Candidate = {
  rectIndex: number;
  sizeX: number;
  sizeY: number;
  rotated: boolean;
  score: number;
};

function findCandidate(free: FreeRect[], piece: CutPiece, fit: FitHeuristic): Candidate | null {
  let best: Candidate | null = null;
  const options = [{ sizeX: piece.length, sizeY: piece.width, rotated: false }];
  if (!piece.grain && piece.length !== piece.width) {
    options.push({ sizeX: piece.width, sizeY: piece.length, rotated: true });
  }

  free.forEach((rect, rectIndex) => {
    for (const option of options) {
      if (option.sizeX > rect.w + EPS || option.sizeY > rect.h + EPS) continue;
      const leftX = rect.w - option.sizeX;
      const leftY = rect.h - option.sizeY;
      const short = Math.min(leftX, leftY);
      const long = Math.max(leftX, leftY);
      let score: number;
      if (fit === 'baf') score = (rect.w * rect.h - option.sizeX * option.sizeY) * 1e4 + short;
      else if (fit === 'blsf') score = long * 1e7 + short;
      else score = short * 1e7 + long;
      if (!best || score < best.score) best = { rectIndex, ...option, score };
    }
  });

  return best;
}

/**
 * Coloca la pieza en la esquina del rectángulo libre y lo divide con un corte guillotina.
 * Cada corte consume `kerf` mm; si el remanente es menor o igual al kerf, se descarta.
 */
function place(board: WorkBoard, candidate: Candidate, item: Item, kerf: number, split: SplitRule): void {
  const rect = board.free[candidate.rectIndex];
  const { piece } = item;

  board.placed.push({
    label: item.label,
    sourceId: piece.id,
    instanceId: item.instanceId,
    name: piece.name,
    x: rect.x,
    y: rect.y,
    sizeX: candidate.sizeX,
    sizeY: candidate.sizeY,
    length: piece.length,
    width: piece.width,
    rotated: candidate.rotated,
    grain: piece.grain,
    color: piece.color,
    edgeLong: piece.edgeLong,
    edgeShort: piece.edgeShort,
  });
  board.used += piece.length * piece.width;
  board.free.splice(candidate.rectIndex, 1);

  const restX = rect.w - candidate.sizeX - kerf;
  const restY = rect.h - candidate.sizeY - kerf;

  let horizontal: boolean; // true: el corte largo atraviesa todo el ancho del rectángulo (franja inferior completa)
  if (split === 'sas') horizontal = rect.w - candidate.sizeX < rect.h - candidate.sizeY;
  else if (split === 'las') horizontal = rect.w - candidate.sizeX >= rect.h - candidate.sizeY;
  else {
    const areaH = Math.max(restX * candidate.sizeY, restY * rect.w);
    const areaV = Math.max(restX * rect.h, restY * candidate.sizeX);
    horizontal = areaH >= areaV;
  }

  const right: FreeRect = {
    x: rect.x + candidate.sizeX + kerf,
    y: rect.y,
    w: restX,
    h: horizontal ? candidate.sizeY : rect.h,
  };
  const below: FreeRect = {
    x: rect.x,
    y: rect.y + candidate.sizeY + kerf,
    w: horizontal ? rect.w : candidate.sizeX,
    h: restY,
  };

  if (right.w > EPS && right.h > EPS) board.free.push(right);
  if (below.w > EPS && below.h > EPS) board.free.push(below);
}
