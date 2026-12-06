export const site = {
  name: 'Carpintero',
  title: 'Optimizador de cortes de madera y melamina gratis | Carpintero',
  description:
    'Calcula el plano de corte de planchas de melamina, MDF y terciado gratis: optimiza el despiece, ve cotas en cada pieza, imprime una hoja por plancha y usa 26 muebles predefinidos.',
  tagline: 'Optimizador de cortes de madera para carpinteros y mueblistas',
  locale: 'es_CL',
};

export const howItWorks = [
  {
    title: 'Define el material y la plancha',
    text: 'Elige el formato (por ejemplo 2400 x 1200 mm o 2500 x 1830 mm), la pérdida de hoja del disco (3,2 mm por defecto) y el refilado de los cantos de fábrica.',
  },
  {
    title: 'Ingresa las piezas o carga un mueble',
    text: 'Escribe largo, ancho y cantidad de cada pieza en milímetros, o carga un diseño del catálogo con el despiece ya calculado. Marca la veta en las piezas que no se pueden girar.',
  },
  {
    title: 'Revisa el plano de corte optimizado',
    text: 'El optimizador ubica las piezas con cortes guillotina, separa las planchas por material y muestra cada pieza con sus cotas, el porcentaje de aprovechamiento y los metros de tapacanto.',
  },
  {
    title: 'Imprime una hoja por plancha',
    text: 'Imprime todas las planchas o solo una. Cada hoja incluye el plano acotado y la tabla de cortes para llevar al taller o a la seccionadora.',
  },
];

export const guide = [
  {
    term: 'Pérdida de hoja (kerf)',
    text: 'Es el material que elimina el disco en cada corte. Una sierra circular o escuadradora típica pierde entre 3 y 4 mm. Carpintero descuenta este valor entre piezas vecinas.',
  },
  {
    term: 'Refilado',
    text: 'Los bordes de fábrica de una plancha suelen venir dañados. Se recomienda descontar 5 a 10 mm por lado en melamina; en HDF de 3 mm normalmente no se refila.',
  },
  {
    term: 'Veta',
    text: 'En tableros con diseño de madera la veta sigue el largo de la plancha. Si una puerta o frente debe mantener la veta vertical, bloquea su rotación.',
  },
  {
    term: 'Fórmula de tapa y base',
    text: 'Con laterales de altura completa, la tapa y la base miden: ancho exterior del mueble − 2 × espesor. En tablero de 18 mm, un módulo de 800 mm lleva tapa de 764 mm.',
  },
  {
    term: 'Cajones con correderas',
    text: 'Un cajón completo lleva frente, 2 laterales, contrafrente, fondo (pieza trasera) y base de HDF. Las correderas telescópicas ocupan 13 mm por lado: la caja exterior mide el hueco interior − 26 mm, el contrafrente y el fondo miden la caja exterior − 2 × espesor, y el largo de los laterales sigue la medida estándar de la corredera (250 a 600 mm).',
  },
  {
    term: 'Repisas',
    text: 'Las repisas móviles miden el ancho interior − 2 mm para entrar y salir sin roce, y se retranquean 20 mm del frente. Cada diseño indica la altura de cada repisa medida desde el piso interior.',
  },
  {
    term: 'Escuadras de refuerzo',
    text: 'En mesas en forma de C la cubierta queda en voladizo. Dos escuadras triangulares bajo la cubierta, unidas al lateral, evitan que ceda con el peso; cada par se obtiene cortando un cuadrado en diagonal.',
  },
  {
    term: 'Traseras',
    text: 'La trasera de HDF 3 mm clavada por detrás mide el exterior del mueble − 4 mm en cada sentido. Va en otro material, por eso se optimiza en planchas separadas.',
  },
];

export const faqs = [
  {
    q: '¿Qué es un optimizador de cortes de madera?',
    a: 'Es una herramienta que distribuye las piezas que necesitas dentro de planchas de tablero para usar la menor cantidad de material. Carpintero calcula el plano de corte, rota piezas cuando conviene y crea nuevas planchas solo cuando faltan.',
  },
  {
    q: '¿Carpintero es gratis?',
    a: 'Sí. Funciona en el navegador, sin registro, y guarda tu proyecto en tu propio equipo.',
  },
  {
    q: '¿Qué tamaño tiene una plancha de melamina?',
    a: 'Los formatos más comunes son 2440 x 1220 mm, 2400 x 1200 mm y 2500 x 1830 mm, con espesores de 15 y 18 mm. Puedes elegir el formato o ingresar medidas personalizadas para cada material.',
  },
  {
    q: '¿Cuánto descontar por el corte del disco?',
    a: 'Usa el espesor del disco, normalmente 3 a 4 mm. El valor inicial es 3,2 mm y lo puedes ajustar con decimales para tu máquina o proveedor.',
  },
  {
    q: '¿Puedo imprimir el plano de corte de cada plancha por separado?',
    a: 'Sí. Cada plancha tiene su botón “Imprimir plancha” y se imprime en una hoja A4 horizontal con el plano acotado y su tabla de cortes. “Imprimir todas” agrega una hoja de resumen.',
  },
  {
    q: '¿Los cortes se pueden hacer en una escuadradora?',
    a: 'Sí. El algoritmo genera cortes guillotina: cada corte atraviesa el trozo completo, como trabaja una escuadradora o una seccionadora.',
  },
  {
    q: '¿Qué pasa si una pieza no cabe en la plancha?',
    a: 'La pieza no se dibuja ni se recorta: aparece en un aviso con el motivo (por ejemplo, que supera el área útil o que solo cabe girada pero tiene la veta bloqueada).',
  },
  {
    q: '¿Las medidas de los muebles predefinidos están listas para fabricar?',
    a: 'Son despieces calculados con fórmulas de carpintería para tablero de 18 mm, correderas de 13 mm y luces de 3 mm, incluyendo repisas, cajones completos y escuadras de refuerzo. Son una base práctica: verifica herrajes, espesor real y escuadra antes de cortar.',
  },
  {
    q: '¿Puedo ver cómo se arma un mueble?',
    a: 'Sí. En el detalle de cada diseño hay una maqueta 3D: puedes abrir y cerrar puertas y cajones, separar las piezas en vista de despiece y recorrer el armado paso a paso (estructura, trasera, repisas, correderas, cajones y frentes), rotando, acercando y desplazando la vista.',
  },
];
