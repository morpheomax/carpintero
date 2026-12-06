/**
 * Verificación del optimizador y del catálogo.
 * Ejecutar: pnpm verify
 */
import { optimizeCuts, type CutPiece, type BoardLayout } from '../src/lib/cuttingOptimizer';
import { furnitureCatalog } from '../src/lib/furnitureCatalog';
import { findInterferences } from '../src/lib/assembly';
import { defaultMaterials, type Material } from '../src/lib/materials';

let failures = 0;
const fail = (message: string) => {
  failures += 1;
  console.error(`✗ ${message}`);
};

function checkBoard(board: BoardLayout, context: string): void {
  const trim = board.edgeTrim;
  const kerf = board.kerf;
  for (const p of board.pieces) {
    if (p.x < trim - 1e-6 || p.y < trim - 1e-6 || p.x + p.sizeX > board.length - trim + 1e-6 || p.y + p.sizeY > board.width - trim + 1e-6) {
      fail(`${context} · plancha ${board.index}: #${p.label} ${p.name} sale del área útil`);
    }
    const expected = p.rotated ? [p.width, p.length] : [p.length, p.width];
    if (expected[0] !== p.sizeX || expected[1] !== p.sizeY) fail(`${context}: #${p.label} medidas alteradas`);
    if (p.grain && p.rotated) fail(`${context}: #${p.label} con veta fue rotada`);
  }
  for (let i = 0; i < board.pieces.length; i += 1) {
    for (let j = i + 1; j < board.pieces.length; j += 1) {
      const a = board.pieces[i];
      const b = board.pieces[j];
      // Separación mínima = kerf (tolerancia numérica).
      const sepX = Math.max(b.x - (a.x + a.sizeX), a.x - (b.x + b.sizeX));
      const sepY = Math.max(b.y - (a.y + a.sizeY), a.y - (b.y + b.sizeY));
      if (sepX < kerf - 1e-6 && sepY < kerf - 1e-6) {
        fail(`${context} · plancha ${board.index}: #${a.label} y #${b.label} se solapan o no respetan el kerf`);
      }
    }
  }
}

function checkRun(pieces: CutPiece[], materials: Material[], context: string): void {
  const result = optimizeCuts(pieces, materials);
  result.boards.forEach((board) => checkBoard(board, context));
  const requested = pieces.reduce((sum, p) => sum + (p.length > 0 && p.width > 0 && p.quantity > 0 ? Math.floor(p.quantity) : 0), 0);
  const placed = result.boards.reduce((sum, b) => sum + b.pieces.length, 0);
  const rejected = result.unplaced.reduce((sum, u) => sum + u.quantity, 0);
  if (placed + rejected !== requested) fail(`${context}: solicitadas ${requested}, colocadas ${placed}, rechazadas ${rejected}`);
  for (const board of result.boards) {
    const mat = materials.find((m) => m.id === board.materialId);
    if (!mat || mat.boardLength !== board.length) fail(`${context}: plancha ${board.index} con material inconsistente`);
  }
}

// 1. Catálogo: optimización correcta y coherencia constructiva del ensamble.
for (const preset of furnitureCatalog) {
  checkRun(preset.pieces, defaultMaterials, preset.id);
  const result = optimizeCuts(preset.pieces, defaultMaterials);
  if (result.unplaced.length) fail(`${preset.id}: piezas que no caben → ${result.unplaced.map((u) => u.name).join(', ')}`);
  if (result.warnings.length) fail(`${preset.id}: advertencias → ${result.warnings.join(' | ')}`);

  const { parts, movables } = preset.assembly;

  // Ninguna pieza (tableros ni herrajes) puede ocupar el volumen de otra.
  for (const [a, b] of findInterferences(parts)) {
    fail(`${preset.id}: interferencia entre ${a.name} (${a.role}) y ${b.name} (${b.role})`);
  }

  // Cada tablero debe tener exactamente un eje igual al espesor de su material.
  for (const part of parts) {
    if (!part.material || part.blank) continue;
    const t = defaultMaterials.find((m) => m.id === part.material)?.thickness;
    const dims = [part.w, part.h, part.d];
    if (!t || !dims.some((d) => Math.abs(d - t) < 0.01)) fail(`${preset.id}: ${part.name} no tiene el espesor de ${part.material} (${dims.join(' x ')})`);
    if (dims.some((d) => d <= 0)) fail(`${preset.id}: ${part.name} con medida no positiva`);
  }

  // Cajones: componentes completos, caja = hueco − 26 mm, dentro del cuerpo.
  for (const movable of movables) {
    const members = parts.filter((p) => p.group === movable.id);
    if (movable.kind === 'door') {
      if (!members.some((p) => p.role === 'door')) fail(`${preset.id}: ${movable.label} sin hoja`);
      continue;
    }
    const roles = (role: string) => members.filter((p) => p.role === role);
    const sides = roles('drawer-side');
    const inner = roles('drawer-inner');
    const bottom = roles('drawer-bottom');
    if (roles('drawer-front').length !== 1 || sides.length !== 2 || inner.length !== 2 || bottom.length !== 1) {
      fail(`${preset.id}: ${movable.label} incompleto (frente, 2 laterales, contrafrente, fondo y base)`);
      continue;
    }
    const x0 = sides[0].x - 13.01;
    const x1 = sides[1].x + sides[1].w + 13.01;
    const slides = parts.filter((p) => p.role === 'slide' && Math.abs(p.z - sides[0].z) < 0.01 && p.y >= sides[0].y - 20 && p.y <= sides[0].y + sides[0].h && p.x >= x0 && p.x + p.w <= x1);
    if (slides.length !== 4) fail(`${preset.id}: ${movable.label} sin sus 4 miembros de corredera`);
    const outer = sides[1].x + sides[1].w - sides[0].x;
    const hollow = outer + 26;
    const fixed = slides.filter((p) => !p.group).sort((a, b) => a.x - b.x);
    if (fixed.length === 2 && Math.abs(fixed[1].x + fixed[1].w - fixed[0].x - hollow) > 0.01) fail(`${preset.id}: ${movable.label} caja ${outer} no deja 13 mm por lado para la corredera`);
    if (Math.abs(inner[0].w - (outer - 36)) > 0.01) fail(`${preset.id}: ${movable.label} contrafrente/fondo no calza entre laterales`);
    if (sides[0].z < 0) fail(`${preset.id}: ${movable.label} corredera más larga que el cuerpo`);
  }
}

// 2. Casos límite.
const base: Omit<CutPiece, 'id' | 'name' | 'length' | 'width' | 'quantity'> = {
  color: '#000', materialId: 'mel18', grain: false, edgeLong: 0, edgeShort: 0,
};
const p = (id: string, length: number, width: number, quantity: number, extra: Partial<CutPiece> = {}): CutPiece => ({ ...base, id, name: id, length, width, quantity, ...extra });

{
  // Pieza que no cabe no debe generar solapamientos ni planchas fantasma.
  const r = optimizeCuts([p('grande', 2600, 600, 1), p('normal', 600, 400, 3)], defaultMaterials);
  if (r.unplaced.length !== 1) fail('pieza gigante debería quedar en unplaced');
  if (r.boards.length !== 1) fail(`se esperaba 1 plancha, hay ${r.boards.length}`);
  checkRun([p('grande', 2600, 600, 1), p('normal', 600, 400, 3)], defaultMaterials, 'gigante');
}
{
  // Entradas inválidas.
  const r = optimizeCuts([p('cero', 0, 300, 1), p('nan', Number.NaN, 300, 1), p('cant0', 300, 300, 0)], defaultMaterials);
  if (r.boards.length !== 0 || r.warnings.length !== 3) fail('entradas inválidas no se filtraron');
}
{
  // Veta bloqueada: una pieza de 1150 x 2000 solo cabe girada → rechazada.
  const r = optimizeCuts([p('veta', 1150, 2000, 1, { grain: true })], defaultMaterials);
  if (r.unplaced.length !== 1) fail('veta bloqueada debería impedir la rotación');
  const r2 = optimizeCuts([p('veta-ok', 1150, 2000, 1)], defaultMaterials);
  if (r2.boards.length !== 1) fail('sin veta debería rotar y caber');
}
{
  // Pieza exacta al área útil.
  const r = optimizeCuts([p('exacta', 2380, 1180, 1)], defaultMaterials);
  if (r.boards.length !== 1 || r.unplaced.length) fail('pieza exacta al área útil debería caber');
}
{
  // Separación por material.
  const r = optimizeCuts([p('a', 600, 400, 2), p('b', 600, 400, 2, { materialId: 'hdf3' })], defaultMaterials);
  if (r.boards.length !== 2 || r.boards[0].materialId === r.boards[1].materialId) fail('materiales deben ir en planchas separadas');
}
{
  // Aleatorio.
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let run = 0; run < 60; run += 1) {
    const pieces = Array.from({ length: 1 + Math.floor(rand() * 14) }, (_, i) =>
      p(`r${run}-${i}`, 50 + Math.floor(rand() * 2300), 40 + Math.floor(rand() * 1200), 1 + Math.floor(rand() * 6), {
        grain: rand() < 0.25,
        materialId: rand() < 0.2 ? 'hdf3' : 'mel18',
      }),
    );
    checkRun(pieces, defaultMaterials, `aleatorio ${run}`);
  }
}

const summary = furnitureCatalog.map((preset) => {
  const r = optimizeCuts(preset.pieces, defaultMaterials);
  return `${preset.name.padEnd(34)} ${String(r.totals.boards).padStart(2)} planchas · uso ${Math.round(r.totals.usage * 100)}%`;
});
console.log(summary.join('\n'));

if (failures) {
  console.error(`\n${failures} verificación(es) fallaron.`);
  process.exit(1);
}
console.log(`\n✓ ${furnitureCatalog.length} presets y casos límite verificados.`);
