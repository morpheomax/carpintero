# Grafo Semántico del Proyecto

## Objetivo central

`Carpintero` es una aplicación web para optimizar cortes de madera sobre planchas completas y ayudar a mueblistas a dimensionar material antes de cortar.

## Convención de medidas (crítica)

- Unidad interna: milímetros.
- Pieza: `length` (largo, sentido de la veta / largo de la plancha) y `width` (ancho).
- Plancha: `boardLength` x `boardWidth` (por defecto `2400 x 1200`). En la plancha, `x` recorre el largo e `y` el ancho.
- Pieza colocada: `sizeX`/`sizeY` = espacio ocupado (girado si `rotated`); `length`/`width` = medida nominal.

## Nodos principales

`Material` — `src/lib/materials.ts`
Propiedades: nombre (editable por el usuario), espesor, formato de plancha, `customFormat` (medida personalizada confirmada), pérdida de hoja (kerf), refilado.
`matchBoardFormat()` devuelve el formato comercial que coincide o `undefined` si es personalizada.
`Medida personalizada` — `src/components/CustomBoardDialog.tsx`: modal que pide largo x ancho, valida, guarda el lado mayor como largo y confirma con toast “Deshacer”.
Predeterminados: Melamina 18, Melamina RH 18, MDF 18, Melamina 15, HDF 3 (sin refilado).
Relación: cada pieza referencia un material por `materialId`; las planchas se generan por material.

`Pieza de corte` — `CutPiece` en `src/lib/cuttingOptimizer.ts`
Propiedades: nombre, largo, ancho, cantidad, color, material, veta (bloquea rotación), canto largo/ancho (0–2).

`Optimizador de corte` — `src/lib/cuttingOptimizer.ts`
Entrada: piezas + materiales. Salida: `{ boards, unplaced, warnings, totals }`.
Algoritmo: guillotina con rectángulos libres; prueba 5 órdenes × 3 heurísticas de ajuste × 3 reglas de división × 2 elecciones de plancha y se queda con la de menos planchas (en empate, la última plancha más libre).
Garantías verificadas: sin solapes, kerf entre piezas, dentro del área útil (refilado), veta respetada, piezas que no caben reportadas (nunca recortadas ni dibujadas).

`Armado del mueble` — `src/lib/assembly.ts`
Piezas como cajas en mm (x ancho, y alto, z fondo→frente) con rol (lateral, tapa, repisa, trasera, puerta, frente/lateral/contrafrente/fondo/base de cajón, corredera, escuadra, herraje…), material, cantos y `group` (pieza que se mueve con una puerta o cajón).
`Movable`: puerta (bisagra y ángulo) o cajón (recorrido). `assemblySteps`/`stepOf`: pasos de armado por rol. `explodeOffsets`: separación del despiece. `cutListFrom`: lista de cortes agrupada desde el armado. `findInterferences`: control de cruces.

`Constructores de muebles` — `src/lib/furnitureBuilders.ts`
`cabinet` (columnas con zonas abiertas/puertas/cajones, repisas, entrepaños, barra, zócalo, patas, travesaños), `desk`, `cTable` (con escuadras). Reglas: T = 18, luz 3 mm, corredera 13 mm/lado, repisas −2 mm y retranqueo 20 mm, trasera HDF −2 mm por borde, caja de cajón = hueco − 26.

`Catálogo de muebles` — `src/lib/furnitureCatalog.ts`
26 presets (10 originales corregidos + 16 basados en `muebles_diseños/`) con categoría, dimensiones, `assembly` y `pieces` (derivadas del armado).

`Plano 2D` — `src/components/BoardDiagram.tsx`
SVG con viewBox en mm; largo horizontal; cotas de ancho y alto dentro de cada pieza; cota combinada para piezas angostas; rayado = sobrante; línea punteada = refilado. Se renderiza también en el servidor (hero).

`Tabla de cortes` — `src/components/CutTable.tsx`
Por plancha, agrupada por pieza: #, nombre, largo, ancho, cantidad, giro, canto, metros de canto, uso y sobrante.

`Resumen por material` — `SummarySheet` en `src/components/CutPlanner.tsx`.

`Vista 3D de plancha` — `src/components/BoardPreview3D.tsx` (carga diferida, selector de plancha).
`Vista frontal / 3D del mueble` — `src/components/FurnitureElevation.tsx` (SVG frontal desde el armado), `src/components/FurnitureViewer3D.tsx` (maqueta interactiva: abrir/cerrar, despiece, pasos de armado, órbita/zoom/desplazamiento; solo en el diálogo de detalle para no exceder contextos WebGL).

`Navegación` — `src/components/SiteHeader.astro`: barra flotante fija separada de la página, menú móvil, scroll a anclas compensado por la altura de la barra, enlace activo por sección.
`Notificaciones` — `src/lib/toast.ts` (`toast()` emite `carpintero:toast`) + `src/components/Toaster.astro` (región aria-live, máximo 3, acción “Deshacer”).

`Planificador` — `src/components/CutPlanner.tsx`
Pasos: 1) material y plancha, 2) piezas, 3) resultado (KPIs, avisos, 3D, planchas con tabla). Guarda el proyecto en `localStorage` (`carpintero:proyecto:v2`).

`Impresión`
Estado `printTarget` (`'all'` o clave de plancha) + `body[data-print]` + clase `no-print`. `@page A4 landscape`; una hoja por plancha; “Imprimir todas” agrega hoja de resumen. El botón del encabezado emite el evento `carpintero:print`.

`Sitio estático / SEO / GEO` — `src/pages/index.astro`, `src/lib/siteContent.ts`
Hero, sección destacada, cómo funciona, guía de medidas, FAQ y recomendaciones en HTML estático.
JSON-LD `@graph`: WebSite, WebApplication, HowTo, FAQPage, ItemList del catálogo.
`src/pages/llms.txt.ts` genera `/llms.txt` desde los mismos datos. `src/pages/robots.txt.ts` permite explícitamente bots de IA. `public/og-image.png` 1200×630. Sitemap con `lastmod`.

`Diseño visual` — `src/styles/global.css`
Referencia actual: imagen enviada por el usuario (estilo “Carpenter”): fondo beige, tarjetas claras redondeadas, café `#6b5a3e`, tipografía display ancha (Unbounded) + Inter, botones píldora con círculo y flecha.

`Verificación` — `scripts/verify.ts` (`pnpm verify`).

## Flujo semántico

Usuario → elige material/plancha → ingresa piezas o carga preset → optimizador agrupa por material, valida, descarta las que no caben, empaqueta con varias estrategias → planchas con piezas ubicadas → plano SVG acotado + tabla + 3D → impresión por plancha.

## Decisiones tomadas

- Unidad interna en milímetros; formato numérico es-CL en pantalla.
- Plancha inicial `2400 x 1200 mm`, kerf `3,2 mm`, refilado `10 mm` en melamina y `0` en HDF.
- Traseras y fondos de cajón en HDF 3 mm, optimizados en planchas separadas.
- Cortes guillotina (realizables en escuadradora).
- Los nombres de piezas del catálogo no llevan medidas (quedaban desfasados al editar).
- Las fotos de `muebles_diseños/` no se publican (origen externo); los presets se dibujan desde su modelo.
- Three.js se carga de forma diferida; el bundle inicial no lo incluye.
- El diseño anterior basado en `Referencia 2.webp` fue reemplazado por la nueva referencia.
- `pnpm` es el gestor; no usar `package-lock.json`.
- `PUBLIC_SITE_URL=https://carpintero.innext.cl` en `.env`; `pnpm package` genera el zip para cPanel.
- La lista de cortes de un preset se deriva siempre de su armado 3D (no se escribe a mano).
- Las acciones destructivas usan toast con “Deshacer” en vez de `confirm()`.
- `muebles_diseños/` y `referencias/` quedan fuera del repositorio (imágenes de terceros).

## Memoria para futuras sesiones

Proyecto cerrado en v2 (2026-12-05); repositorio https://github.com/morpheomax/carpintero, publicación en https://carpintero.innext.cl. Revisar primero `README.md`, `TAREAS.md` y este archivo. Ejecutar `pnpm verify` tras cambiar el optimizador o el catálogo.
