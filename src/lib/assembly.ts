import type { CutPiece } from './cuttingOptimizer';
import { defaultMaterials } from './materials';

/**
 * Modelo de ensamble de un mueble.
 *
 * Coordenadas en mm. x: ancho (izquierda → derecha), y: alto (piso → arriba),
 * z: profundidad (fondo → frente). Cada pieza es una caja alineada a los ejes
 * (o una cuña triangular para escuadras). La lista de cortes, la vista frontal,
 * el 3D, el despiece y las notas de armado se derivan de este modelo.
 */

export type PartRole =
  | 'side'
  | 'top'
  | 'bottom'
  | 'shelf'
  | 'fixed-shelf'
  | 'divider'
  | 'rail'
  | 'plinth'
  | 'back'
  | 'door'
  | 'drawer-front'
  | 'drawer-side'
  | 'drawer-inner'
  | 'drawer-bottom'
  | 'support'
  | 'slide'
  | 'handle'
  | 'rod'
  | 'leg';

export type Box = { x: number; y: number; z: number; w: number; h: number; d: number };

/** Cuña de escuadra en el plano XY (espesor en z). `corner` = esquina del ángulo recto. */
export type Wedge = { corner: 'tl' | 'tr' | 'bl' | 'br' };

export type AssemblyPart = Box & {
  id: string;
  name: string;
  role: PartRole;
  /** Material de corte; vacío para herrajes (correderas, tiradores, patas, barra). */
  material?: string;
  edgeLong?: number;
  edgeShort?: number;
  grain?: boolean;
  /** Fracción de una pieza de corte (dos escuadras salen de un cuadrado cortado en diagonal). */
  cutShare?: number;
  /** Medidas del tablero en bruto cuando no coinciden con la caja (escuadras). */
  blank?: { length: number; width: number };
  wedge?: Wedge;
  /** Grupo móvil al que pertenece (puerta o cajón). */
  group?: string;
};

export type Movable =
  | { id: string; kind: 'door'; label: string; hinge: 'left' | 'right'; pivot: { x: number; z: number }; angle: number }
  | { id: string; kind: 'drawer'; label: string; travel: number };

export type AssemblyNote = { topic: 'Repisas' | 'Cajones' | 'Puertas' | 'Estructura' | 'Herrajes'; text: string };

export type Assembly = {
  parts: AssemblyPart[];
  movables: Movable[];
  notes: AssemblyNote[];
};

export const HARDWARE_ROLES: PartRole[] = ['slide', 'handle', 'rod', 'leg'];

/** Orden de armado: cada pieza pertenece a un paso. */
export const assemblySteps: Array<{ label: string; roles: PartRole[] }> = [
  { label: 'Estructura', roles: ['side', 'bottom', 'top', 'divider', 'fixed-shelf', 'rail', 'plinth', 'support', 'leg'] },
  { label: 'Trasera', roles: ['back'] },
  { label: 'Repisas', roles: ['shelf', 'rod'] },
  { label: 'Correderas', roles: ['slide'] },
  { label: 'Cajas de cajón', roles: ['drawer-side', 'drawer-inner', 'drawer-bottom'] },
  { label: 'Puertas y frentes', roles: ['door', 'drawer-front', 'handle'] },
];

export function stepOf(role: PartRole): number {
  return assemblySteps.findIndex((step) => step.roles.includes(role));
}

const thicknessOf = (material: string) => defaultMaterials.find((m) => m.id === material)?.thickness ?? 18;

export class AssemblyBuilder {
  parts: AssemblyPart[] = [];
  movables: Movable[] = [];
  notes: AssemblyNote[] = [];
  private seq = 0;

  add(part: Omit<AssemblyPart, 'id'>): AssemblyPart {
    const full = { ...part, id: `p${(this.seq += 1)}` };
    this.parts.push(full);
    return full;
  }

  /** Tablero de corte. */
  panel(name: string, role: PartRole, box: Box, material: string, options: Partial<AssemblyPart> = {}): AssemblyPart {
    return this.add({ name, role, material, ...box, ...defaultEdges(role), ...options });
  }

  /** Herraje (no se corta). */
  hardware(name: string, role: PartRole, box: Box, options: Partial<AssemblyPart> = {}): AssemblyPart {
    return this.add({ name, role, ...box, ...options });
  }

  movable(movable: Movable): void {
    this.movables.push(movable);
  }

  note(topic: AssemblyNote['topic'], text: string): void {
    this.notes.push({ topic, text });
  }

  build(): Assembly {
    return { parts: this.parts, movables: this.movables, notes: this.notes };
  }
}

function defaultEdges(role: PartRole): Pick<AssemblyPart, 'edgeLong' | 'edgeShort'> {
  switch (role) {
    case 'door':
    case 'drawer-front':
      return { edgeLong: 2, edgeShort: 2 };
    case 'side':
    case 'bottom':
    case 'shelf':
    case 'fixed-shelf':
    case 'divider':
    case 'rail':
    case 'drawer-side':
    case 'drawer-inner':
      return { edgeLong: 1, edgeShort: 0 };
    case 'top':
      return { edgeLong: 1, edgeShort: 0 };
    default:
      return { edgeLong: 0, edgeShort: 0 };
  }
}

/** Largo y ancho de corte de una pieza: descarta el eje del espesor. */
export function cutSize(part: AssemblyPart): { length: number; width: number } | null {
  if (!part.material) return null;
  if (part.blank) return part.blank;
  const t = thicknessOf(part.material);
  const dims = [part.w, part.h, part.d];
  let thicknessAxis = 0;
  dims.forEach((value, index) => {
    if (Math.abs(value - t) < Math.abs(dims[thicknessAxis] - t)) thicknessAxis = index;
  });
  const others = dims.filter((_, index) => index !== thicknessAxis);
  return { length: round(Math.max(...others)), width: round(Math.min(...others)) };
}

const round = (value: number) => Math.round(value * 10) / 10;

const pieceColors = ['#c98a4b', '#a8743f', '#ddb67a', '#8a5f37', '#c49a63', '#e8cfa0', '#9c6b3f', '#b98b57', '#d6a46a', '#7d5634'];

/** Lista de cortes agrupada a partir del ensamble. */
export function cutListFrom(assembly: Assembly, prefix: string): CutPiece[] {
  const groups = new Map<string, CutPiece & { share: number }>();
  for (const part of assembly.parts) {
    const size = cutSize(part);
    if (!size || !part.material) continue;
    const key = [part.name, part.material, size.length, size.width, part.edgeLong ?? 0, part.edgeShort ?? 0, part.grain ? 1 : 0].join('|');
    const existing = groups.get(key);
    const share = part.cutShare ?? 1;
    if (existing) {
      existing.share += share;
      continue;
    }
    const index = groups.size;
    groups.set(key, {
      id: `${prefix}-${index + 1}`,
      name: part.name,
      length: size.length,
      width: size.width,
      quantity: 0,
      share,
      color: part.material.startsWith('hdf') ? '#e9dcc4' : pieceColors[index % pieceColors.length],
      materialId: part.material,
      grain: Boolean(part.grain),
      edgeLong: part.edgeLong ?? 0,
      edgeShort: part.edgeShort ?? 0,
    });
  }
  return [...groups.values()].map(({ share, ...piece }) => ({ ...piece, quantity: Math.ceil(share - 1e-9) }));
}

export function boundsOf(parts: Box[]): Box {
  const minX = Math.min(...parts.map((p) => p.x));
  const minY = Math.min(...parts.map((p) => p.y));
  const minZ = Math.min(...parts.map((p) => p.z));
  const maxX = Math.max(...parts.map((p) => p.x + p.w));
  const maxY = Math.max(...parts.map((p) => p.y + p.h));
  const maxZ = Math.max(...parts.map((p) => p.z + p.d));
  return { x: minX, y: minY, z: minZ, w: maxX - minX, h: maxY - minY, d: maxZ - minZ };
}

const centerOf = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: b.z + b.d / 2 });

/**
 * Desplazamiento de cada pieza en la vista de despiece (mm, con factor 1).
 * Las piezas se alejan del centro del mueble; las de un cajón o puerta se alejan
 * primero en grupo y luego entre sí.
 */
export function explodeOffsets(assembly: Assembly): Map<string, { x: number; y: number; z: number }> {
  const bounds = boundsOf(assembly.parts);
  const c = centerOf(bounds);
  const groupCenters = new Map<string, { x: number; y: number; z: number }>();
  for (const movable of assembly.movables) {
    const members = assembly.parts.filter((p) => p.group === movable.id);
    if (members.length) groupCenters.set(movable.id, centerOf(boundsOf(members)));
  }

  const offsets = new Map<string, { x: number; y: number; z: number }>();
  for (const part of assembly.parts) {
    const p = centerOf(part);
    const bias = roleBias(part.role, bounds);
    if (part.group && groupCenters.has(part.group)) {
      const g = groupCenters.get(part.group)!;
      const isDrawer = assembly.movables.find((m) => m.id === part.group)?.kind === 'drawer';
      offsets.set(part.id, {
        x: (g.x - c.x) * 0.5 + (p.x - g.x) * 1.4,
        y: (g.y - c.y) * 0.5 + (p.y - g.y) * 1.6,
        z: (isDrawer ? bounds.d * 0.9 : bounds.d * 0.7) + (p.z - g.z) * 1.4 + bias.z * 0.3,
      });
      continue;
    }
    offsets.set(part.id, {
      x: (p.x - c.x) * 0.55 + bias.x,
      y: (p.y - c.y) * 0.45 + bias.y,
      z: (p.z - c.z) * 0.6 + bias.z,
    });
  }
  return offsets;
}

function roleBias(role: PartRole, b: Box): { x: number; y: number; z: number } {
  switch (role) {
    case 'top':
      return { x: 0, y: b.h * 0.22, z: 0 };
    case 'bottom':
    case 'plinth':
      return { x: 0, y: -b.h * 0.12, z: 0 };
    case 'back':
      return { x: 0, y: 0, z: -b.d * 0.9 };
    case 'shelf':
    case 'rod':
      return { x: 0, y: 0, z: b.d * 0.55 };
    case 'slide':
      return { x: 0, y: 0, z: b.d * 0.25 };
    case 'leg':
      return { x: 0, y: -b.h * 0.15, z: 0 };
    default:
      return { x: 0, y: 0, z: 0 };
  }
}

/** Interferencias entre piezas (volumen compartido). Usado por la verificación. */
export function findInterferences(parts: AssemblyPart[], tolerance = 0.05): Array<[AssemblyPart, AssemblyPart]> {
  const hits: Array<[AssemblyPart, AssemblyPart]> = [];
  for (let i = 0; i < parts.length; i += 1) {
    for (let j = i + 1; j < parts.length; j += 1) {
      const a = parts[i];
      const b = parts[j];
      const overlap = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0) > tolerance;
      if (overlap(a.x, a.x + a.w, b.x, b.x + b.w) && overlap(a.y, a.y + a.h, b.y, b.y + b.h) && overlap(a.z, a.z + a.d, b.z, b.z + b.d)) {
        hits.push([a, b]);
      }
    }
  }
  return hits;
}
