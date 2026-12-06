/**
 * Materiales de plancha. Todas las medidas en milímetros.
 * - boardLength: lado largo de la plancha (sentido de la veta cuando existe).
 * - boardWidth: lado corto de la plancha.
 * - kerf: pérdida por corte (espesor del disco).
 * - edgeTrim: refilado perimetral; los cantos de fábrica no se consideran útiles.
 */
export type Material = {
  id: string;
  name: string;
  thickness: number;
  boardLength: number;
  boardWidth: number;
  kerf: number;
  edgeTrim: number;
  /** true cuando el usuario confirmó una medida de plancha personalizada. */
  customFormat?: boolean;
};

export const DEFAULT_MATERIAL_ID = 'mel18';

export const defaultMaterials: Material[] = [
  { id: 'mel18', name: 'Melamina 18 mm', thickness: 18, boardLength: 2400, boardWidth: 1200, kerf: 3.2, edgeTrim: 10 },
  { id: 'mel18rh', name: 'Melamina RH 18 mm', thickness: 18, boardLength: 2400, boardWidth: 1200, kerf: 3.2, edgeTrim: 10 },
  { id: 'mdf18', name: 'MDF 18 mm', thickness: 18, boardLength: 2400, boardWidth: 1200, kerf: 3.2, edgeTrim: 5 },
  { id: 'mel15', name: 'Melamina 15 mm', thickness: 15, boardLength: 2400, boardWidth: 1200, kerf: 3.2, edgeTrim: 10 },
  { id: 'hdf3', name: 'HDF / Trupán 3 mm', thickness: 3, boardLength: 2400, boardWidth: 1200, kerf: 3.2, edgeTrim: 0 },
];

/** Formatos comerciales habituales (largo x ancho). */
export const boardFormats: Array<{ label: string; length: number; width: number }> = [
  { label: '2400 x 1200', length: 2400, width: 1200 },
  { label: '2440 x 1220', length: 2440, width: 1220 },
  { label: '2500 x 1830', length: 2500, width: 1830 },
  { label: '2440 x 1520', length: 2440, width: 1520 },
  { label: '2750 x 1830', length: 2750, width: 1830 },
];

/** Formato comercial que coincide con la medida de la plancha, o undefined si es personalizada. */
export function matchBoardFormat(material: Pick<Material, 'boardLength' | 'boardWidth' | 'customFormat'>) {
  if (material.customFormat) return undefined;
  return boardFormats.find((f) => f.length === material.boardLength && f.width === material.boardWidth);
}

export function findMaterial(materials: Material[], id: string): Material | undefined {
  return materials.find((material) => material.id === id);
}
