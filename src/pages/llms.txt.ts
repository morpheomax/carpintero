import { furnitureCatalog, presetPieceCount } from '../lib/furnitureCatalog';
import { defaultMaterials } from '../lib/materials';
import { faqs, guide, howItWorks, site } from '../lib/siteContent';

const siteUrl = import.meta.env.PUBLIC_SITE_URL || 'https://carpintero.app';

/** Resumen en Markdown para buscadores y asistentes de IA (estándar llms.txt). */
export function GET() {
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `${site.name} es una aplicación web gratuita, en español, que funciona en el navegador sin registro. Calcula el plano de corte de planchas de tablero (melamina, MDF, HDF, terciado) para carpinteros, mueblistas y aficionados.`,
    '',
    '## Capacidades',
    '',
    '- Optimización de cortes guillotina (aptos para escuadradora o seccionadora), probando varias estrategias y eligiendo la que usa menos planchas.',
    '- Planchas separadas por material y espesor; formato, pérdida de hoja (kerf) y refilado configurables por material.',
    '- Bloqueo de rotación por veta, cálculo de tapacanto en metros lineales y aviso de piezas que no caben.',
    '- Plano 2D en SVG con cotas dentro de cada pieza, tabla de cortes por plancha y resumen por material.',
    '- Impresión en A4 horizontal: una hoja por plancha, o todas con hoja de resumen.',
    '- Vista 3D de cada plancha y maquetas 3D de muebles con apertura de puertas y cajones, vista de despiece y armado paso a paso.',
    `- Catálogo de ${furnitureCatalog.length} muebles con despiece calculado por fórmula.`,
    '',
    '## Cómo se usa',
    '',
    ...howItWorks.map((step, i) => `${i + 1}. **${step.title}**: ${step.text}`),
    '',
    '## Materiales predeterminados',
    '',
    ...defaultMaterials.map((m) => `- ${m.name}: plancha ${m.boardLength} x ${m.boardWidth} mm, pérdida de hoja ${m.kerf} mm, refilado ${m.edgeTrim} mm.`),
    '',
    '## Fórmulas de dimensionamiento',
    '',
    ...guide.map((g) => `- **${g.term}**: ${g.text}`),
    '',
    '## Catálogo de muebles',
    '',
    ...furnitureCatalog.map((p) => `- **${p.name}** (${p.category}, ${p.dimensions.width} x ${p.dimensions.height} x ${p.dimensions.depth} mm, ${presetPieceCount(p)} piezas): ${p.description}`),
    '',
    '## Preguntas frecuentes',
    '',
    ...faqs.flatMap((f) => [`### ${f.q}`, '', f.a, '']),
    '## Enlaces',
    '',
    `- [Aplicación](${siteUrl}/)`,
    `- [Planificador](${siteUrl}/#planificador)`,
    `- [Catálogo](${siteUrl}/#catalogo)`,
    `- [Guía de medidas](${siteUrl}/#guia)`,
    `- [Preguntas frecuentes](${siteUrl}/#preguntas)`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
}
