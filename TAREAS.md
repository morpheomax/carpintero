# Tareas del Proyecto

## Completado

- Crear proyecto base con Astro, React, Three.js y Motion.
- Crear página principal en `src/pages/index.astro`.
- Crear componente principal `CutPlanner`.
- Crear entrada editable para plancha estándar de `1200 x 2400 mm`.
- Crear campo editable para pérdida de hoja, por defecto actual `3,2 mm`.
- Crear CRUD básico de piezas: agregar, editar y quitar.
- Implementar cálculo interno en milímetros.
- Implementar rotación automática de piezas.
- Implementar creación automática de nuevas planchas cuando falta espacio.
- Implementar vista 2D del plano de corte.
- Implementar vista 3D inicial con Three.js para la primera plancha.
- Crear catálogo inicial de muebles con medidas realistas.
- Aplicar diseño basado solo en `Referencia 2.webp`.
- Crear `README.md`, `TAREAS.md` y `GRAFO_SEMANTICO.md` como memoria persistente del proyecto.
- Migrar gestor de paquetes de `npm` a `pnpm`.
- Eliminar `package-lock.json` y generar `pnpm-lock.yaml`.
- Verificar instalación y compilación con `pnpm install` y `pnpm build`.
- Agregar `.gitignore` para ignorar `node_modules/`, `dist/`, `.astro/`, `.DS_Store` y `package-lock.json`.
- Ejecutar `pnpm audit` después de la migración.
- Limitar altura de módulos grandes a la altura de pantalla con scroll interno en desktop.
- Ajustar inputs para que el contenido se vea correctamente en desktop y mobile.
- Separar planchas dentro de la vista 3D.
- Quitar bordes redondeados de la plancha 2D.
- Agregar muestras 3D de muebles predefinidos en el catálogo.
- Reemplazar link de README por sección de recomendaciones y descargo de responsabilidad.
- Verificar compilación con `pnpm build` después de los ajustes responsivos y 3D.
- Quitar fondo negro exterior y usar página a ancho completo con margen lateral.
- Ajustar filas de inputs de piezas para mantener contenido visible y acción de eliminar en la misma línea.
- Reemplazar botón “Quitar” por icono de eliminación.
- Agregar impresión del plano de corte con estilos específicos para print.
- Agregar cotas visibles en la vista 3D para planchas y cortes.
- Ampliar catálogo a 10 muebles modulares listos para fabricar.
- Ajustar maquetas 3D del catálogo para que no se corten con la base visual.
- Verificar compilación con `pnpm build` después de esta iteración.
- Simplificar `tsconfig.json` para usar solo `astro/tsconfigs/strict`.
- Compactar hero y tarjeta lateral para evitar scroll interno.
- Compactar escala visual e inputs de piezas para mejorar lectura en línea.
- Mover medidas de la vista 3D dentro de cada pieza y quitar cotas externas ruidosas.
- Mejorar impresión para que cada plancha vaya en una hoja con cotas internas.
- Quitar piso circular de los modelos 3D del catálogo.
- Verificar compilación con `pnpm build` después de corregir `tsconfig` y UI.
- Cambiar pérdida de hoja inicial a `3,2 mm` y permitir decimales con `step=0.1`.
- Alinear entrada de datos y vista 3D con la misma altura en desktop.
- Mover los planos de corte debajo de la fila principal y compactar su tamaño visual.
- Reemplazar icono de eliminar por basurero SVG.
- Completar presets con cajones para incluir frente, costados, trasera y fondo de cajón.
- Renombrar presets con una línea más moderna y modular.
- Verificar compilación con `pnpm build` después de los cambios de layout, catálogo y kerf.
- Agregar SEO técnico para publicación en hosting cPanel.
- Agregar metadatos completos, canonical, Open Graph, Twitter Card y JSON-LD.
- Agregar `@astrojs/sitemap` para generar sitemap estático.
- Agregar endpoint `robots.txt` dependiente de `PUBLIC_SITE_URL`.
- Agregar `favicon.svg`, `og-image.svg`, `site.webmanifest` y `.env.example`.
- Documentar publicación en cPanel y envío de sitemap a buscadores.

- **v2 (2026-12-05)**
- Corregir solapamiento de piezas cuando una pieza no cabía (se creaba plancha con área libre completa).
- Validar entradas vacías, cero, negativas o NaN con advertencias en lugar de piezas fantasma.
- Agregar refilado por material, veta (bloqueo de rotación) y tapacanto por pieza.
- Agregar materiales por pieza con planchas separadas por material (melamina, RH, MDF, HDF 3 mm).
- Reescribir optimizador guillotina con múltiples estrategias y selección de la mejor.
- Corregir medidas del catálogo con fórmulas (cajones de velador y cómoda, frentes de cómoda, rack TV, traseras HDF, luces de puertas, holguras de repisas).
- Agregar 16 muebles nuevos basados en `muebles_diseños/` (total 26) con categorías.
- Plano 2D en SVG con cotas de ancho y alto dentro de cada corte.
- Tabla de cortes por plancha y resumen por material.
- Impresión por plancha individual y de todas (A4 horizontal, una hoja por plancha).
- Rediseño UI/UX al estilo de la nueva referencia (beige/café, Unbounded + Inter, píldoras con flecha).
- Vista 3D con selector de plancha y carga diferida de Three.js.
- Vista frontal acotada y maqueta 3D generadas desde el mismo modelo del mueble.
- Guardado local del proyecto.
- SEO: contenido estático indexable, JSON-LD (WebSite, WebApplication, HowTo, FAQPage, ItemList), OG PNG, hreflang, sitemap con lastmod.
- GEO: `/llms.txt` generado y `robots.txt` con bots de IA permitidos.
- Script `pnpm verify` para optimizador y catálogo.
- Corregir navegación del menú y botón “Comenzar” hacia Planificador y Catálogo: scroll por JS con verificación final, corrección al cargar con `#hash` y vistas 3D sin re-medición en cada scroll (`frameloop="demand"` en planchas).
- Corregir desaparición del planificador y catálogo en `pnpm dev`: la carga diferida del 3D fallaba (Vite re-optimizaba three/drei) y sin límite de errores React desmontaba todo. Se agregó `ViewerBoundary` y `optimizeDeps.include` para librerías 3D.

- **Armado real de muebles (2026-12-05)**
- Nuevo modelo de armado (`assembly.ts`) y constructores paramétricos (`furnitureBuilders.ts`): los 26 diseños se arman pieza a pieza y la lista de cortes se deriva del armado.
- Repisas y entrepaños fijos incluidos con su posición (notas de armado por mueble).
- Cajones completos: frente, 2 laterales, contrafrente, fondo, base HDF y espacio de corredera (13 mm por lado, largo estándar).
- Mesa en C con escuadras de refuerzo bajo la cubierta.
- Maqueta 3D interactiva: abrir/cerrar puertas y cajones, vista de despiece con separación ajustable, armado paso a paso, rotar/acercar/desplazar, ficha de la pieza al pasar el cursor.
- `pnpm verify` revisa interferencias entre piezas, cajones completos y correderas.
- Navbar separado en `SiteHeader.astro`: barra flotante fija, compacta al hacer scroll, menú móvil animado; navegación compensada por la altura de la barra.
- Toasts globales (`src/lib/toast.ts` + `Toaster.astro`) con “Deshacer” al eliminar pieza, vaciar lista o cargar diseño (reemplaza el `confirm()`); aviso al imprimir sin piezas y al recuperar el proyecto guardado.
- Modal de detalle con animación de entrada/salida (hoja inferior en móvil).
- Dominio de producción `https://carpintero.innext.cl` en `.env`; `pnpm package` genera el zip para cPanel.
- Repositorio en GitHub: https://github.com/morpheomax/carpintero (rama `main`, sin fotos de terceros de `muebles_diseños/` y `referencias/`).

## Estado: proyecto cerrado (2026-12-05)

Versión v2 terminada, verificada (`tsc`, `pnpm verify`, `pnpm build`) y empaquetada para publicar en https://carpintero.innext.cl con `pnpm package` → `carpintero-dist.zip` (extraer en la raíz del subdominio en cPanel). Lo que sigue son mejoras opcionales para una próxima etapa.

## Ajustes posteriores al cierre (2026-12-05)

- Nombre de la plancha editable (no solo melamina): se confirma al salir del campo con toast y “Deshacer”; si queda vacío se restaura el anterior con aviso.
- Formato “Personalizado” abre un modal para ingresar largo x ancho; al confirmar el selector queda marcado como “Personalizado (L x A)” con enlace “Editar”, y toast con “Deshacer”. Editar largo/ancho a mano también lo marca como personalizado.

## Mejoras opcionales (próxima etapa)

- Revisar en navegadores reales la impresión (Chrome, Safari, Firefox) y la vista 3D en móviles.
- Tras publicar, enviar `https://carpintero.innext.cl/sitemap-index.xml` en Search Console y Bing Webmaster Tools.
- Ajuste fino de herrajes en la maqueta (bisagras de cazoleta, tiradores reales).
- Exportación PDF directa y etiquetas imprimibles por pieza.
- Orden de cortes (secuencia guillotina) en la hoja impresa.
- Guardar varios proyectos y exportar/importar JSON o CSV.
- Retazos reutilizables como planchas de entrada.
- Selector de unidades visibles (mm/cm).
- Revisar vulnerabilidad baja en `esbuild` transitiva por Astro/Vite.

## Regla permanente

Cuando se realicen cambios relevantes, actualizar este archivo junto con `README.md` y `GRAFO_SEMANTICO.md`.
