# Carpintero

Aplicación web para carpinteros y mueblistas que permite dimensionar cortes de madera sobre planchas completas, visualizar el plano en 2D y previsualizar el resultado en 3D.

Estado: **v2 cerrada (2026-12-05)**. Producción: https://carpintero.innext.cl · Repositorio: https://github.com/morpheomax/carpintero

## Stack

- Astro
- React
- Three.js mediante `@react-three/fiber` y `@react-three/drei`
- Motion mediante `motion/react`
- TypeScript
- pnpm como gestor de paquetes
- SEO técnico y GEO: metadatos, JSON-LD, sitemap, robots con bots de IA, Open Graph y `/llms.txt`

## Estado actual (v2)

La app permite:

- Definir materiales por pieza (parten como Melamina 18, Melamina RH 18, MDF 18, Melamina 15, HDF 3 mm) con nombre editable (pino ensamblado, aglomerado, terciado u otro tablero), formato de plancha comercial o medida personalizada confirmada en un modal, pérdida de hoja (kerf, `3,2 mm` por defecto, con decimales) y refilado por material.
- Agregar, editar, duplicar y quitar piezas: largo, ancho, cantidad, material, veta (bloquea la rotación) y tapacanto por lado.
- Optimizar con cortes guillotina; las planchas se generan por material y se crean solo cuando faltan.
- Ver avisos claros de piezas que no caben o datos inválidos (no se recortan ni se dibujan).
- Ver cada plancha en un plano 2D SVG con cotas de ancho y alto dentro de cada corte.
- Ver la tabla de cortes de cada plancha y un resumen por material con metros de tapacanto.
- Imprimir una plancha individual o todas (A4 horizontal, una hoja por plancha, más hoja de resumen).
- Revisar cualquier plancha en 3D (selector de plancha).
- Cargar 26 muebles del catálogo (reemplazar o agregar a la lista), con vista frontal acotada, despiece, notas de armado y maqueta 3D interactiva.
- En la maqueta 3D: abrir y cerrar puertas y cajones (clic en la pieza o botón), ver el despiece separando las piezas (con control de separación), recorrer el armado paso a paso (estructura → trasera → repisas → correderas → cajas de cajón → puertas y frentes), rotar, acercar y desplazar; al pasar sobre una pieza se ve su medida de corte y material.
- Navegación flotante separada del contenido, con menú móvil, transiciones, modal con animación de entrada/salida y notificaciones (toasts) con “Deshacer” al eliminar, vaciar o cargar un diseño.
- Guardar el proyecto automáticamente en el navegador (`localStorage`).

## Convención de medidas

- Todo en milímetros.
- **Largo** = sentido largo de la plancha (y de la veta). **Ancho** = perpendicular.
- Una pieza con veta marcada nunca se gira.

## Línea visual

Referencia actual: imagen de estilo “Carpenter” enviada en la iteración v2 (reemplaza a `Referencia 2.webp`).

- Fondo beige, página clara con tarjetas redondeadas y sombras suaves.
- Café `#6b5a3e` para acciones; botones píldora con círculo blanco y flecha.
- Títulos en Unbounded (display ancha) y texto en Inter, ambas autoalojadas con `@fontsource`.
- Hero centrado con mosaico (plano real de corte + vistas frontales) y botón “Comenzar” encastrado.
- Planificador en tres pasos; en móvil las piezas se muestran como tarjetas.

## Algoritmo de corte

Archivo: `src/lib/cuttingOptimizer.ts`.

1. Valida piezas y las agrupa por material.
2. Separa las piezas que no caben en el área útil (plancha − refilado) en ninguna orientación permitida.
3. Empaqueta con rectángulos libres y cortes guillotina; cada corte descuenta el kerf.
4. Prueba 5 órdenes de piezas × 3 heurísticas de ajuste × 3 reglas de división × 2 criterios de plancha, y conserva el resultado con menos planchas (en empate, el que deja la última plancha más libre).

Correcciones respecto a v1: una pieza que no cabía generaba una plancha cuya área seguía libre y otras piezas se dibujaban encima; las piezas grandes se recortaban en silencio; entradas vacías generaban piezas de 0 mm; el kerf no consideraba refilado ni veta.

Verificación: `pnpm verify` comprueba solapes, kerf, área útil, veta, conteo de piezas y coherencia del catálogo en los 26 presets y 60 casos aleatorios.

## Catálogo

Archivos: `src/lib/assembly.ts` (modelo de armado: piezas como cajas en mm, roles, movimientos, pasos de armado, despiece), `src/lib/furnitureBuilders.ts` (constructores paramétricos: módulo con columnas y zonas de repisas/puertas/cajones, escritorio, mesa en C), `src/lib/furnitureCatalog.ts` (26 diseños), `src/components/FurnitureCatalog.tsx`, `FurnitureElevation.tsx`, `FurnitureViewer3D.tsx`.

Cada mueble se construye como un **armado 3D real**; la lista de cortes se deriva de ese armado, así la vista, la maqueta y el despiece nunca se contradicen. `pnpm verify` comprueba que ninguna pieza se cruce con otra, que cada cajón tenga sus 6 piezas y 4 miembros de corredera, y que las holguras cuadren.

Fórmulas usadas (tablero T = 18 mm):

- Laterales a altura completa; tapa y base = ancho − 2T.
- Repisas: hueco − 2 mm, retranqueo 20 mm; las notas de armado indican la altura de cada repisa.
- Traseras HDF 3 mm: exterior − 4 mm (en su propia plancha).
- Puertas y frentes sobrepuestos con luz de 3 mm; embutidos con 2 mm por lado.
- Cajones completos con corredera telescópica (13 mm por lado): frente, 2 laterales, contrafrente, fondo (pieza trasera) y base HDF. Caja = hueco − 26 mm; contrafrente y fondo = caja − 2T; laterales y base al largo estándar de corredera (250–600 mm).
- Mesas en C: escuadras triangulares de refuerzo bajo la cubierta (cada par sale de un cuadrado cortado en diagonal).

Correcciones de presets existentes: caja de cajón del velador y la cómoda más ancha que el hueco útil; frentes de cómoda que dejaban 140 mm sin cubrir; laterales del rack TV con profundidad inconsistente; fondos de 18 mm en lugar de HDF.

16 muebles nuevos adaptados a tablero desde las fichas de `muebles_diseños/`: isla de cocina, ropero 110, mesas de noche (cajón y nicho), organizador de juguetes, escritorio con cajonera, librero moderno, rack TV con cajones, mesa de centro, mesa auxiliar en C, mesa auxiliar de entrada, zapatero 4 niveles, banco zapatero, estantería para plantas, organizador de baño y estación para mascotas. Se descartaron sillones, sillas, camas y piezas curvas o de madera maciza que no se dimensionan desde plancha. Las fotos de esas fichas no se publican.

## Recomendaciones y responsabilidad

La navegación incluye una sección de recomendaciones en lugar de un link directo al README.

La app indica que el usuario debe verificar medidas, veta, espesor, escuadra, pérdida de hoja y seguridad antes de cortar. La herramienta entrega una referencia visual y de planificación; la ejecución del corte queda bajo responsabilidad del usuario.

## Comandos

Instalar dependencias:

```bash
pnpm install
```

Ejecutar desarrollo:

```bash
pnpm dev
```

Compilar:

```bash
pnpm build
```

Verificar optimizador y catálogo:

```bash
pnpm verify
```

Compilar con el dominio real (ya definido en `.env`):

```bash
pnpm build
```

Generar el paquete para el hosting (`carpintero-dist.zip` con el contenido de `dist/`):

```bash
pnpm package
```

## SEO y publicación en cPanel

Dominio de producción: `https://carpintero.innext.cl` (en `.env`, `PUBLIC_SITE_URL`).

Rutas SEO/GEO generadas:

- `/llms.txt` (resumen para buscadores y asistentes de IA, generado desde el catálogo y la FAQ)
- `/robots.txt` (permite explícitamente GPTBot, ClaudeBot, PerplexityBot, Google-Extended, etc.)
- `/sitemap-index.xml`
- `/site.webmanifest`
- `/favicon.svg`
- `/og-image.png` (1200×630; `og-image.svg` es la fuente)

Pasos para cPanel:

1. Ejecutar `pnpm package` (compila y genera `carpintero-dist.zip`).
2. Entrar a cPanel y abrir el administrador de archivos en la carpeta raíz del subdominio `carpintero.innext.cl`.
3. Subir `carpintero-dist.zip` y usar “Extraer” en esa carpeta (los archivos quedan en la raíz, sin subcarpeta `dist`).
4. Verificar que `https://carpintero.innext.cl/robots.txt` cargue correctamente.
5. Verificar que `https://carpintero.innext.cl/sitemap-index.xml` cargue correctamente.
6. En Google Search Console, agregar la propiedad del dominio y enviar `https://carpintero.innext.cl/sitemap-index.xml`.
7. En Bing Webmaster Tools, agregar el sitio y enviar el mismo sitemap.

Importante: no subir la carpeta `dist` como subcarpeta; subir su contenido interno a `public_html`.

## Notas de verificación

- `pnpm verify`, `tsc --noEmit` y `pnpm build` pasan sin errores.
- Three.js se carga de forma diferida: el bundle inicial del planificador pesa ~180 kB; el chunk 3D (~900 kB) solo se descarga al mostrar una vista 3D.
- Impresión verificada en Chrome: hoja de resumen + una hoja A4 horizontal por plancha.
- `pnpm audit` reportaba 1 vulnerabilidad baja en `esbuild` (transitiva por Astro/Vite).

## Regla de memoria del proyecto

Cada vez que se modifique, corrija, cree o cambie algo importante, se deben actualizar estos archivos:

- `README.md`: estado funcional y explicación para el usuario.
- `TAREAS.md`: pendientes, completados y próximos pasos.
- `GRAFO_SEMANTICO.md`: mapa semántico del proyecto y relaciones entre módulos.
