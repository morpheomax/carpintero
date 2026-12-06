const numberFormat = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Número en formato chileno (coma decimal, punto de miles). */
export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** Milímetros con unidad: 1.830 mm, 3,2 mm. */
export function formatMm(value: number): string {
  return `${numberFormat.format(value)} mm`;
}

/** Medida de plancha o pieza: largo x ancho mm. */
export function formatSize(length: number, width: number): string {
  return `${numberFormat.format(length)} x ${numberFormat.format(width)} mm`;
}

/** Área en m² a partir de mm². */
export function formatArea(mm2: number): string {
  return `${twoDecimals.format(mm2 / 1_000_000)} m²`;
}

export function formatMeters(value: number): string {
  return `${twoDecimals.format(value)} m`;
}

export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}
