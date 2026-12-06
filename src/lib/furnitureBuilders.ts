import { AssemblyBuilder, type Assembly } from './assembly';

/**
 * Constructores paramétricos de muebles. Medidas en mm.
 *
 * Reglas constructivas:
 * - T = espesor del tablero (18 mm). Laterales a altura completa; tapa, base y entrepaños entre laterales.
 * - Frentes sobrepuestos cubren el canto de los paneles vecinos (completo en bordes, medio en divisiones) con luz de 3 mm.
 * - Frentes embutidos: 2 mm de luz por lado, dentro del cuerpo.
 * - Repisas regulables: 2 mm más angostas que el hueco y 20 mm retranqueadas (más el espesor si hay frente embutido).
 * - Cajones: corredera telescópica de 13 mm por lado; caja exterior = hueco − 26 mm; laterales de caja a largo de corredera;
 *   contrafrente y fondo entre laterales (caja − 2T); base HDF 3 mm clavada bajo la caja.
 * - Trasera HDF 3 mm clavada por detrás, 2 mm más chica que el cuerpo en cada borde.
 */

export const T = 18;
const HDF = 'hdf3';
const REVEAL = 1.5; // media luz entre frentes sobrepuestos (3 mm entre vecinos)
const INSET_GAP = 2;
const SLIDE_GAP = 13;
const SLIDE_LENGTHS = [600, 550, 500, 450, 400, 350, 300, 250];

type Rect = { x0: number; x1: number; y0: number; y1: number };
/** Cuánto canto de panel vecino cubre un frente sobrepuesto en cada borde. */
type Cover = { left: number; right: number; bottom: number; top: number };

export type FrontMode = 'overlay' | 'inset';

export type Zone =
  | { kind: 'open'; height: number | 'auto'; shelves?: number | number[]; dividers?: number; rod?: boolean | number }
  | { kind: 'doors'; height: number | 'auto'; doors: 1 | 2; hinge?: 'left' | 'right'; shelves?: number | number[]; mode?: FrontMode; rod?: boolean | number }
  | { kind: 'drawers'; height: number | 'auto'; count: number; mode?: FrontMode; boxHeight?: number };

export type Column = { width?: number | 'auto'; zones: Zone[] };

export type CabinetSpec = {
  width: number;
  height: number;
  /** Profundidad del cuerpo (sin frentes sobrepuestos ni vuelo de cubierta). */
  depth: number;
  material?: string;
  /** between: tapa entre laterales · overlay: cubierta sobre laterales · rails: travesaños para cubierta de cocina. */
  top: 'between' | 'overlay' | 'rails';
  overhang?: { front?: number; sides?: number; back?: number };
  /** Altura del zócalo frontal (la base se eleva). */
  plinth?: number;
  /** Elevar la base sin zócalo (mesas). */
  raise?: number;
  /** Patas (herraje) bajo el cuerpo. */
  legs?: number;
  bottom?: boolean;
  back?: boolean;
  /** Refuerzos traseros verticales (cuando no hay trasera). */
  backRails?: number;
  columns: Column[];
};

/* ------------------------------------------------------------------ */

export function cabinet(spec: CabinetSpec, b = new AssemblyBuilder()): Assembly {
  const W = spec.width;
  const H = spec.height;
  const D = spec.depth;
  const mat = spec.material ?? 'mel18';
  const legs = spec.legs ?? 0;
  const plinth = spec.plinth ?? 0;
  const raise = spec.raise ?? 0;
  const hasBottom = spec.bottom !== false;
  const sideTop = spec.top === 'overlay' ? H - T : H;
  const sideH = sideTop - legs;

  // Patas
  if (legs > 0) {
    for (const [x, z] of [[20, 20], [W - 60, 20], [20, D - 60], [W - 60, D - 60]]) {
      b.hardware('Pata', 'leg', { x, y: 0, z, w: 40, h: legs, d: 40 });
    }
    b.note('Herrajes', `4 patas de ${legs} mm bajo la base.`);
  }

  // Laterales
  b.panel('Lateral', 'side', { x: 0, y: legs, z: 0, w: T, h: sideH, d: D }, mat);
  b.panel('Lateral', 'side', { x: W - T, y: legs, z: 0, w: T, h: sideH, d: D }, mat);

  // Tapa / cubierta / travesaños
  if (spec.top === 'between') {
    b.panel('Tapa', 'top', { x: T, y: H - T, z: 0, w: W - 2 * T, h: T, d: D }, mat);
  } else if (spec.top === 'overlay') {
    const o = { front: 0, sides: 0, back: 0, ...spec.overhang };
    b.panel('Cubierta', 'top', { x: -o.sides, y: H - T, z: -o.back, w: W + 2 * o.sides, h: T, d: D + o.front + o.back }, mat, { edgeLong: 2, edgeShort: 2 });
  } else {
    b.panel('Travesaño superior', 'rail', { x: T, y: H - T, z: D - 100, w: W - 2 * T, h: T, d: 100 }, mat);
    b.panel('Travesaño superior', 'rail', { x: T, y: H - T, z: 0, w: W - 2 * T, h: T, d: 100 }, mat, { edgeLong: 0 });
    b.note('Estructura', 'Travesaños superiores de 100 mm para atornillar la cubierta.');
  }

  // Base y zócalo
  const baseY = legs + plinth + raise;
  if (hasBottom) b.panel(raise ? 'Repisa inferior' : 'Base', 'bottom', { x: T, y: baseY, z: 0, w: W - 2 * T, h: T, d: D }, mat);
  if (plinth > 0) {
    b.panel('Zócalo', 'plinth', { x: T, y: legs, z: D - 50 - T, w: W - 2 * T, h: plinth, d: T }, mat, { edgeLong: 0 });
    b.note('Estructura', `Zócalo de ${plinth} mm retranqueado 50 mm.`);
  }

  const inner: Rect = {
    x0: T,
    x1: W - T,
    y0: hasBottom ? baseY + T : baseY,
    y1: H - T,
  };

  // Trasera o refuerzos
  const backRails = spec.back === false ? spec.backRails ?? 0 : 0;
  if (spec.back !== false) {
    b.panel('Trasera', 'back', { x: 2, y: legs + 2, z: -3, w: W - 4, h: sideTop - legs - 4, d: 3 }, HDF);
  } else if (backRails > 0) {
    b.panel('Refuerzo trasero', 'rail', { x: T, y: inner.y1 - backRails, z: 0, w: W - 2 * T, h: backRails, d: T }, mat, { edgeLong: 0 });
    b.panel('Refuerzo trasero', 'rail', { x: T, y: inner.y0, z: 0, w: W - 2 * T, h: backRails, d: T }, mat, { edgeLong: 0 });
  }

  // Columnas
  const columns = spec.columns;
  const available = inner.x1 - inner.x0 - T * (columns.length - 1);
  const fixed = columns.reduce((sum, c) => sum + (typeof c.width === 'number' ? c.width : 0), 0);
  const autoCount = columns.filter((c) => typeof c.width !== 'number').length;
  const autoWidth = autoCount ? (available - fixed) / autoCount : 0;

  let x = inner.x0;
  columns.forEach((column, index) => {
    const width = typeof column.width === 'number' ? column.width : autoWidth;
    if (index > 0) {
      const z0 = backRails > 0 ? T : 0;
      b.panel('División', 'divider', { x: x - T, y: inner.y0, z: z0, w: T, h: inner.y1 - inner.y0, d: D - z0 }, mat);
    }
    const bay: Rect = { x0: x, x1: x + width, y0: inner.y0, y1: inner.y1 };
    const cover: Cover = {
      left: index === 0 ? T : T / 2,
      right: index === columns.length - 1 ? T : T / 2,
      bottom: hasBottom ? T : 0,
      top: spec.top === 'overlay' ? 0 : T,
    };
    buildColumn(b, column, bay, cover, D, mat, columns.length > 1 ? index + 1 : 0, backRails > 0);
    x += width + T;
  });

  return b.build();
}

function buildColumn(b: AssemblyBuilder, column: Column, bay: Rect, cover: Cover, D: number, mat: string, columnNumber: number, backRails: boolean) {
  const zones = column.zones;
  const available = bay.y1 - bay.y0 - T * (zones.length - 1);
  const fixed = zones.reduce((sum, z) => sum + (typeof z.height === 'number' ? z.height : 0), 0);
  const autoCount = zones.filter((z) => typeof z.height !== 'number').length;
  const autoHeight = autoCount ? (available - fixed) / autoCount : 0;
  const where = columnNumber ? ` (columna ${columnNumber})` : '';

  let y = bay.y0;
  zones.forEach((zone, index) => {
    const height = typeof zone.height === 'number' ? zone.height : autoHeight;
    if (index > 0) {
      b.panel('Entrepaño fijo', 'fixed-shelf', { x: bay.x0, y: y - T, z: backRails ? T : 0, w: bay.x1 - bay.x0, h: T, d: backRails ? D - T : D }, mat);
      b.note('Estructura', `Entrepaño fijo${where} a ${fmt(y - T)} mm del piso (cara inferior).`);
    }
    const rect: Rect = { x0: bay.x0, x1: bay.x1, y0: y, y1: y + height };
    const zoneCover: Cover = {
      ...cover,
      bottom: index === 0 ? cover.bottom : T / 2,
      top: index === zones.length - 1 ? cover.top : T / 2,
    };
    const inset = zone.kind !== 'open' && zone.mode === 'inset';

    if (zone.kind === 'open' || zone.kind === 'doors') {
      const zBack = backRails ? T : 0;
      addShelves(b, rect, zone.shelves, D - 20 - (inset ? T : 0) - zBack, zBack, mat, where);
    }
    if (zone.kind === 'open' && zone.dividers) {
      const n = zone.dividers;
      const step = (rect.x1 - rect.x0 - n * T) / (n + 1);
      for (let i = 1; i <= n; i += 1) {
        const dx = rect.x0 + step * i + T * (i - 1);
        b.panel('División de nicho', 'divider', { x: dx, y: rect.y0, z: backRails ? T : 0, w: T, h: rect.y1 - rect.y0, d: D - 20 - (backRails ? T : 0) }, mat);
      }
    }
    if ((zone.kind === 'open' || zone.kind === 'doors') && zone.rod) {
      // rod: true = 70 mm bajo el techo de la zona; número = altura del eje desde la base de la zona.
      const ry = typeof zone.rod === 'number' ? rect.y0 + zone.rod - 12 : rect.y1 - 70;
      b.hardware('Barra de colgar', 'rod', { x: rect.x0 + 2, y: ry, z: D / 2 - 12, w: rect.x1 - rect.x0 - 4, h: 25, d: 25 });
      b.note('Herrajes', `Barra de colgar${where} a ${fmt(ry)} mm del piso.`);
    }
    if (zone.kind === 'doors') {
      addDoors(b, rect, zoneCover, D, zone.doors, zone.hinge ?? 'left', zone.mode ?? 'overlay', mat);
    }
    if (zone.kind === 'drawers') {
      addDrawers(b, rect, zoneCover, D, zone.count, zone.mode ?? 'overlay', mat, zone.boxHeight);
    }
    y += height + T;
  });
}

/** Repisas regulables distribuidas en una zona (cantidad) o en alturas dadas (cara superior desde la base de la zona). */
function addShelves(b: AssemblyBuilder, rect: Rect, shelves: number | number[] | undefined, depth: number, z: number, mat: string, where: string) {
  if (!shelves || (Array.isArray(shelves) && !shelves.length)) return;
  const height = rect.y1 - rect.y0;
  const tops = Array.isArray(shelves)
    ? shelves
    : Array.from({ length: shelves }, (_, i) => ((height - shelves * T) / (shelves + 1)) * (i + 1) + T * (i + 1));
  const positions: string[] = [];
  for (const top of tops) {
    const y = rect.y0 + top - T;
    b.panel('Repisa', 'shelf', { x: rect.x0 + 1, y, z, w: rect.x1 - rect.x0 - 2, h: T, d: depth }, mat);
    positions.push(`${fmt(y)} mm`);
  }
  b.note('Repisas', `Repisas${where}: cara inferior a ${positions.join(', ')} del piso (${fmt(rect.x1 - rect.x0 - 2)} x ${fmt(depth)} mm, sobre soportes).`);
}

let doorSeq = 0;
let drawerSeq = 0;

export function resetSequences() {
  doorSeq = 0;
  drawerSeq = 0;
}

/** Puertas de una zona. */
export function addDoors(b: AssemblyBuilder, rect: Rect, cover: Cover, D: number, count: 1 | 2, hinge: 'left' | 'right', mode: FrontMode, mat: string) {
  const front = frontRect(rect, cover, mode);
  const z = mode === 'overlay' ? D : D - T;
  const leaf = (front.x1 - front.x0 - (count - 1) * 2 * REVEAL) / count;
  for (let i = 0; i < count; i += 1) {
    const x0 = front.x0 + i * (leaf + 2 * REVEAL);
    const side: 'left' | 'right' = count === 2 ? (i === 0 ? 'left' : 'right') : hinge;
    doorSeq += 1;
    const id = `door-${doorSeq}`;
    const h = front.y1 - front.y0;
    b.panel('Puerta', 'door', { x: x0, y: front.y0, z, w: leaf, h, d: T }, mat, { group: id });
    // Tirador vertical en el borde opuesto a las bisagras
    const hx = side === 'left' ? x0 + leaf - 40 : x0 + 28;
    const hy = Math.min(front.y0 + h * 0.5, front.y0 + h - 160);
    b.hardware('Tirador', 'handle', { x: hx, y: hy - 64, z: z + T, w: 12, h: Math.min(128, h * 0.4), d: 25 }, { group: id });
    b.movable({
      id,
      kind: 'door',
      label: `Puerta ${doorSeq}`,
      hinge: side,
      pivot: { x: side === 'left' ? x0 : x0 + leaf, z: z + T },
      angle: side === 'left' ? -1.75 : 1.75,
    });
    b.note('Puertas', `Puerta ${fmt(h)} x ${fmt(leaf)} mm, ${mode === 'overlay' ? 'sobrepuesta' : 'embutida'}, bisagras a la ${side === 'left' ? 'izquierda' : 'derecha'} (${h > 1500 ? 4 : h > 900 ? 3 : 2} bisagras cazoleta 35 mm).`);
  }
}

/** Cajones completos: frente, laterales, contrafrente, fondo, base y correderas. */
export function addDrawers(b: AssemblyBuilder, rect: Rect, cover: Cover, D: number, count: number, mode: FrontMode, mat: string, boxHeight?: number) {
  const front = frontRect(rect, cover, mode);
  const faceH = (front.y1 - front.y0 - (count - 1) * 2 * REVEAL) / count;
  const slotH = (rect.y1 - rect.y0) / count;
  const zFront = mode === 'overlay' ? D : D - T;
  const slide = SLIDE_LENGTHS.find((length) => length <= zFront - 10) ?? 250;
  const hollow = rect.x1 - rect.x0;
  const outer = hollow - 2 * SLIDE_GAP;
  const innerW = outer - 2 * T;
  const bh = Math.max(60, Math.min(boxHeight ?? Infinity, Math.floor((Math.min(faceH - 30, slotH - 30)) / 10) * 10));

  for (let i = 0; i < count; i += 1) {
    drawerSeq += 1;
    const id = `drawer-${drawerSeq}`;
    const fy = front.y0 + i * (faceH + 2 * REVEAL);
    const slotY = rect.y0 + i * slotH;
    const by = slotY + 12; // base de la caja
    const sy = by + 3; // laterales sobre la base HDF
    const z0 = zFront - slide;
    const bx0 = rect.x0 + SLIDE_GAP;
    const bx1 = rect.x1 - SLIDE_GAP;

    b.panel('Frente cajón', 'drawer-front', { x: front.x0, y: fy, z: zFront, w: front.x1 - front.x0, h: faceH, d: T }, mat, { group: id });
    b.hardware('Tirador', 'handle', { x: (front.x0 + front.x1) / 2 - 64, y: fy + faceH / 2 - 6, z: zFront + T, w: 128, h: 12, d: 25 }, { group: id });
    b.panel('Lateral cajón', 'drawer-side', { x: bx0, y: sy, z: z0, w: T, h: bh, d: slide }, mat, { group: id });
    b.panel('Lateral cajón', 'drawer-side', { x: bx1 - T, y: sy, z: z0, w: T, h: bh, d: slide }, mat, { group: id });
    b.panel('Contrafrente cajón', 'drawer-inner', { x: bx0 + T, y: sy, z: zFront - T, w: innerW, h: bh, d: T }, mat, { group: id });
    b.panel('Fondo cajón', 'drawer-inner', { x: bx0 + T, y: sy, z: z0, w: innerW, h: bh, d: T }, mat, { group: id });
    b.panel('Base cajón', 'drawer-bottom', { x: bx0, y: by, z: z0, w: outer, h: 3, d: slide }, HDF, { group: id });

    // Correderas: miembro fijo (al cuerpo) y móvil (a la caja) en el espacio de 13 mm
    const ry = sy + Math.min(bh / 2, 40) - 17;
    b.hardware('Corredera (fija)', 'slide', { x: rect.x0, y: ry, z: z0, w: 6, h: 35, d: slide });
    b.hardware('Corredera (fija)', 'slide', { x: rect.x1 - 6, y: ry, z: z0, w: 6, h: 35, d: slide });
    b.hardware('Corredera (móvil)', 'slide', { x: rect.x0 + 6.5, y: ry, z: z0, w: 6, h: 35, d: slide }, { group: id });
    b.hardware('Corredera (móvil)', 'slide', { x: rect.x1 - 12.5, y: ry, z: z0, w: 6, h: 35, d: slide }, { group: id });

    b.movable({ id, kind: 'drawer', label: `Cajón ${drawerSeq}`, travel: slide * 0.85 });
  }

  b.note(
    'Cajones',
    `${count} ${count > 1 ? 'cajones' : 'cajón'}: hueco ${fmt(hollow)} mm − 2 × ${SLIDE_GAP} mm de corredera = caja de ${fmt(outer)} mm. ` +
      `Correderas telescópicas de ${slide} mm. Laterales ${slide} x ${bh} mm, contrafrente y fondo ${fmt(innerW)} x ${bh} mm, base HDF ${fmt(outer)} x ${slide} mm. ` +
      `Frente ${mode === 'overlay' ? 'sobrepuesto' : 'embutido'} de ${fmt(front.x1 - front.x0)} x ${fmt(faceH)} mm.`,
  );
}

function frontRect(rect: Rect, cover: Cover, mode: FrontMode): Rect {
  if (mode === 'inset') {
    return { x0: rect.x0 + INSET_GAP, x1: rect.x1 - INSET_GAP, y0: rect.y0 + INSET_GAP, y1: rect.y1 - INSET_GAP };
  }
  return {
    x0: rect.x0 - cover.left + REVEAL,
    x1: rect.x1 + cover.right - REVEAL,
    y0: rect.y0 - cover.bottom + REVEAL,
    y1: rect.y1 + cover.top - REVEAL,
  };
}

/* ------------------------------------------------------------------ */
/* Escritorio                                                         */
/* ------------------------------------------------------------------ */

export function desk(spec: { width: number; height: number; depth: number; pedestal?: { width: number; drawers: number } }): Assembly {
  const b = new AssemblyBuilder();
  const { width: W, height: H, depth: D } = spec;
  const mat = 'mel18';
  const legH = H - T;
  const bodyD = D - 20; // laterales retranqueados 20 mm bajo la cubierta

  b.panel('Cubierta', 'top', { x: 0, y: legH, z: 0, w: W, h: T, d: D }, mat, { edgeLong: 2, edgeShort: 2 });
  b.panel('Lateral', 'side', { x: 0, y: 0, z: 0, w: T, h: legH, d: bodyD }, mat);
  b.panel('Lateral', 'side', { x: W - T, y: 0, z: 0, w: T, h: legH, d: bodyD }, mat);

  const pedestal = spec.pedestal;
  const leftEnd = pedestal ? W - pedestal.width : W - T;
  if (pedestal) {
    const px = W - pedestal.width;
    b.panel('Lateral interior cajonera', 'side', { x: px, y: 0, z: 0, w: T, h: legH, d: bodyD }, mat);
    const plinth = 60;
    b.panel('Zócalo cajonera', 'plinth', { x: px + T, y: 0, z: bodyD - 50 - T, w: pedestal.width - 2 * T, h: plinth, d: T }, mat, { edgeLong: 0 });
    b.panel('Base cajonera', 'bottom', { x: px + T, y: plinth, z: 0, w: pedestal.width - 2 * T, h: T, d: bodyD }, mat);
    b.panel('Trasera cajonera', 'back', { x: px + 2, y: 2, z: -3, w: pedestal.width - 4, h: legH - 4, d: 3 }, HDF);
    addDrawers(b, { x0: px + T, x1: W - T, y0: plinth + T, y1: legH }, { left: T, right: T, bottom: T, top: 0 }, bodyD, pedestal.drawers, 'overlay', mat);
    b.panel('Faldón', 'rail', { x: T, y: legH - 300, z: 40, w: px - T, h: 300, d: T }, mat, { edgeLong: 1 });
  } else {
    b.panel('Faldón', 'rail', { x: T, y: legH - 300, z: 40, w: W - 2 * T, h: 300, d: T }, mat, { edgeLong: 1 });
    b.panel('Travesaño frontal', 'rail', { x: T, y: legH - 80, z: bodyD - 60 - T, w: leftEnd - T, h: 80, d: T }, mat);
  }
  b.note('Estructura', 'Cubierta atornillada desde abajo con escuadras metálicas o tarugos cada 250 mm. Faldón a 40 mm del borde trasero.');
  return b.build();
}

/* ------------------------------------------------------------------ */
/* Mesa auxiliar en C con escuadras de refuerzo                        */
/* ------------------------------------------------------------------ */

export function cTable(spec: { width: number; height: number; depth: number; gusset?: number; pocket?: number }): Assembly {
  const b = new AssemblyBuilder();
  const { width: W, height: H, depth: D } = spec;
  const mat = 'mel18';
  const g = spec.gusset ?? 140;
  const pocket = spec.pocket ?? 60;
  const ux = W - T - pocket; // montante desplazado para dejar el revistero por fuera
  const innerH = H - 2 * T;

  b.panel('Base', 'bottom', { x: 0, y: 0, z: 0, w: W, h: T, d: D }, mat, { edgeLong: 2, edgeShort: 2 });
  b.panel('Cubierta', 'top', { x: 0, y: H - T, z: 0, w: W, h: T, d: D }, mat, { edgeLong: 2, edgeShort: 2 });
  b.panel('Montante', 'side', { x: ux, y: T, z: 0, w: T, h: innerH, d: D }, mat, { edgeLong: 2 });

  // Revistero exterior: frente y tapas
  b.panel('Frente revistero', 'side', { x: W - T, y: T, z: T, w: T, h: 200, d: D - 2 * T }, mat, { edgeLong: 1, edgeShort: 0 });
  b.panel('Tapa revistero', 'divider', { x: ux + T, y: T, z: 0, w: pocket, h: 200, d: T }, mat, { edgeLong: 1 });
  b.panel('Tapa revistero', 'divider', { x: ux + T, y: T, z: D - T, w: pocket, h: 200, d: T }, mat, { edgeLong: 1 });

  // Escuadras: dos bajo la cubierta y dos sobre la base, del lado del voladizo
  const zs = [30, D - 30 - T];
  for (const z of zs) {
    b.panel('Escuadra de refuerzo', 'support', { x: ux - g, y: H - T - g, z, w: g, h: g, d: T }, mat, {
      wedge: { corner: 'tr' },
      cutShare: 0.5,
      blank: { length: g, width: g },
      edgeLong: 0,
      edgeShort: 0,
    });
    b.panel('Escuadra de refuerzo', 'support', { x: ux - g, y: T, z, w: g, h: g, d: T }, mat, {
      wedge: { corner: 'br' },
      cutShare: 0.5,
      blank: { length: g, width: g },
      edgeLong: 0,
      edgeShort: 0,
    });
  }
  b.note('Estructura', `4 escuadras de ${g} x ${g} mm (2 cuadrados cortados en diagonal), encoladas y atornilladas entre montante y cubierta/base: evitan que el voladizo de ${fmt(ux)} mm ceda con el peso.`);
  b.note('Estructura', 'Unir cubierta y base al montante con 3 tornillos 4 x 50 mm y tarugos; revistero exterior de 60 mm.');
  return b.build();
}

export const fmt = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ','));
