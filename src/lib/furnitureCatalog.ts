import { boundsOf, cutListFrom, type Assembly } from './assembly';
import type { CutPiece } from './cuttingOptimizer';
import { cabinet, cTable, desk, resetSequences } from './furnitureBuilders';

/**
 * Catálogo de muebles. Cada mueble se define como un ensamble de piezas ubicadas
 * (ver `furnitureBuilders.ts`); la lista de cortes se deriva del ensamble, por lo que
 * repisas, cajones completos (frente, laterales, contrafrente, fondo, base), correderas
 * y refuerzos quedan siempre coherentes con el modelo 3D.
 */

export type FurnitureCategory = 'Cocina' | 'Dormitorio' | 'Living' | 'Oficina' | 'Baño' | 'Recibidor' | 'Infantil';

export type FurniturePreset = {
  id: string;
  name: string;
  category: FurnitureCategory;
  description: string;
  notes?: string;
  /** Medidas totales (incluye frentes, cubierta y patas). */
  dimensions: { width: number; height: number; depth: number };
  assembly: Assembly;
  pieces: CutPiece[];
};

type PresetInput = Omit<FurniturePreset, 'assembly' | 'pieces' | 'dimensions'> & { build: () => Assembly };

function preset(input: PresetInput): FurniturePreset {
  resetSequences();
  const assembly = input.build();
  const solid = assembly.parts.filter((part) => part.role !== 'handle');
  const bounds = boundsOf(solid);
  const { build: _build, ...rest } = input;
  return {
    ...rest,
    dimensions: { width: Math.round(bounds.w), height: Math.round(bounds.h), depth: Math.round(bounds.d) },
    assembly,
    pieces: cutListFrom(assembly, input.id),
  };
}

const RH = 'mel18rh';

export const furnitureCatalog: FurniturePreset[] = [
  /* ---------------- Cocina ---------------- */
  preset({
    id: 'base-cocina-80',
    name: 'Base cocina 80 cm',
    category: 'Cocina',
    description: 'Módulo base de cocina con dos puertas, repisa regulable y travesaños para recibir la cubierta.',
    notes: 'Cuerpo de 720 mm sin patas niveladoras ni cubierta de cocina (agregar 100–150 mm de patas).',
    build: () =>
      cabinet({ width: 800, height: 720, depth: 560, top: 'rails', columns: [{ zones: [{ kind: 'doors', height: 'auto', doors: 2, shelves: 1 }] }] }),
  }),
  preset({
    id: 'colgante-cocina-80',
    name: 'Colgante cocina 80 cm',
    category: 'Cocina',
    description: 'Módulo aéreo con dos puertas y repisa regulable.',
    notes: 'Colgar con escuadras o riel colgador atornillado a la tapa y a la trasera reforzada.',
    build: () =>
      cabinet({ width: 800, height: 600, depth: 320, top: 'between', columns: [{ zones: [{ kind: 'doors', height: 'auto', doors: 2, shelves: 1 }] }] }),
  }),
  preset({
    id: 'isla-cocina-120',
    name: 'Isla de cocina 120 cm',
    category: 'Cocina',
    description: 'Isla con cubierta sobrepuesta, dos cajones superiores y repisas abiertas, sobre ruedas o patas.',
    notes: 'Basada en ficha de isla de cocina 120 x 90 x 60 cm. Ruedas de 80 mm no incluidas en el despiece.',
    build: () =>
      cabinet({
        width: 1200,
        height: 900,
        depth: 580,
        top: 'overlay',
        overhang: { front: 20 },
        legs: 80,
        back: false,
        backRails: 100,
        columns: [
          { zones: [{ kind: 'open', height: 'auto', shelves: 1 }, { kind: 'drawers', height: 170, count: 1 }] },
          { zones: [{ kind: 'open', height: 'auto', shelves: 1 }, { kind: 'drawers', height: 170, count: 1 }] },
        ],
      }),
  }),

  /* ---------------- Dormitorio ---------------- */
  preset({
    id: 'closet-120',
    name: 'Clóset modular 120 cm',
    category: 'Dormitorio',
    description: 'Clóset con división central: repisas a la izquierda y zona de colgar con repisa superior a la derecha, dos puertas.',
    build: () =>
      cabinet({
        width: 1200,
        height: 2000,
        depth: 550,
        top: 'between',
        columns: [
          { zones: [{ kind: 'doors', height: 'auto', doors: 1, hinge: 'left', shelves: 5 }] },
          { zones: [{ kind: 'doors', height: 'auto', doors: 1, hinge: 'right', shelves: [1700], rod: 1600 }] },
        ],
      }),
  }),
  preset({
    id: 'ropero-110',
    name: 'Ropero abierto 110 cm',
    category: 'Dormitorio',
    description: 'Ropero con zona de colgar de 76 cm, cinco entrepaños laterales, repisa superior e inferior y zócalo.',
    notes: 'Basado en ficha de ropero 110 x 210 x 45 cm.',
    build: () =>
      cabinet({
        width: 1100,
        height: 2100,
        depth: 450,
        top: 'between',
        plinth: 132,
        columns: [
          { width: 286, zones: [{ kind: 'open', height: 'auto', shelves: 5 }] },
          {
            zones: [
              { kind: 'open', height: 282 },
              { kind: 'open', height: 'auto', rod: true },
              { kind: 'open', height: 360 },
            ],
          },
        ],
      }),
  }),
  preset({
    id: 'velador-45',
    name: 'Velador 45 cm con cajón',
    category: 'Dormitorio',
    description: 'Velador con cajón superior sobre correderas y nicho abierto.',
    build: () =>
      cabinet({
        width: 450,
        height: 600,
        depth: 400,
        top: 'between',
        columns: [{ zones: [{ kind: 'open', height: 'auto' }, { kind: 'drawers', height: 160, count: 1 }] }],
      }),
  }),
  preset({
    id: 'mesa-noche-cajon-45',
    name: 'Mesa de noche con cajón',
    category: 'Dormitorio',
    description: 'Mesa de noche con cubierta sobrepuesta, cajón embutido, nicho inferior y zócalo.',
    notes: 'Adaptación en tablero de la ficha “Mesa de noche con cajón” 45 x 60 x 35 cm.',
    build: () =>
      cabinet({
        width: 450,
        height: 600,
        depth: 350,
        top: 'overlay',
        plinth: 60,
        columns: [{ zones: [{ kind: 'open', height: 'auto' }, { kind: 'drawers', height: 140, count: 1, mode: 'inset' }] }],
      }),
  }),
  preset({
    id: 'mesa-noche-nicho-50',
    name: 'Mesa de noche con nicho',
    category: 'Dormitorio',
    description: 'Mesa de noche con nicho superior abierto, dos cajones y zócalo.',
    notes: 'Basada en ficha 50 x 55 x 45 cm (nicho 31 cm, base 8 cm).',
    build: () =>
      cabinet({
        width: 500,
        height: 550,
        depth: 450,
        top: 'overlay',
        plinth: 80,
        columns: [{ zones: [{ kind: 'drawers', height: 250, count: 2 }, { kind: 'open', height: 'auto' }] }],
      }),
  }),
  preset({
    id: 'comoda-80',
    name: 'Cómoda 4 cajones 80 cm',
    category: 'Dormitorio',
    description: 'Cómoda con cuatro cajones completos sobre correderas telescópicas.',
    build: () =>
      cabinet({ width: 800, height: 900, depth: 450, top: 'between', columns: [{ zones: [{ kind: 'drawers', height: 'auto', count: 4 }] }] }),
  }),

  /* ---------------- Infantil ---------------- */
  preset({
    id: 'organizador-juguetes-80',
    name: 'Organizador de juguetes',
    category: 'Infantil',
    description: 'Organizador con seis nichos para cajas en dos niveles y estante superior abierto.',
    notes: 'Basado en ficha 80 x 90 x 35 cm. Laterales rectos; el corte inclinado y las asas se hacen en taller.',
    build: () =>
      cabinet({
        width: 800,
        height: 900,
        depth: 350,
        top: 'between',
        columns: [
          {
            zones: [
              { kind: 'open', height: 300, dividers: 2 },
              { kind: 'open', height: 300, dividers: 2 },
              { kind: 'open', height: 'auto' },
            ],
          },
        ],
      }),
  }),

  /* ---------------- Oficina ---------------- */
  preset({
    id: 'escritorio-120',
    name: 'Escritorio home office 120 cm',
    category: 'Oficina',
    description: 'Escritorio recto con cubierta sobrepuesta, faldón posterior y travesaño frontal de rigidez.',
    build: () => desk({ width: 1200, height: 750, depth: 600 }),
  }),
  preset({
    id: 'escritorio-cajonera-120',
    name: 'Escritorio con cajonera',
    category: 'Oficina',
    description: 'Escritorio con cajonera de tres cajones completos, zócalo y faldón.',
    notes: 'Basado en ficha de escritorio 120 x 75 x 60 cm con cajonera lateral.',
    build: () => desk({ width: 1200, height: 750, depth: 600, pedestal: { width: 400, drawers: 3 } }),
  }),

  /* ---------------- Living ---------------- */
  preset({
    id: 'librero-90',
    name: 'Librero abierto 90 cm',
    category: 'Living',
    description: 'Librero de cinco niveles con cuatro repisas regulables y trasera.',
    build: () => cabinet({ width: 900, height: 1800, depth: 300, top: 'between', columns: [{ zones: [{ kind: 'open', height: 'auto', shelves: 4 }] }] }),
  }),
  preset({
    id: 'librero-moderno-100',
    name: 'Librero moderno 100 cm',
    category: 'Living',
    description: 'Librero con divisor central, repisas en ambas columnas y una puerta embutida abajo a la derecha.',
    notes: 'Basado en ficha “Librero moderno” 100 x 160 x 30 cm.',
    build: () =>
      cabinet({
        width: 1000,
        height: 1600,
        depth: 300,
        top: 'between',
        columns: [
          { zones: [{ kind: 'open', height: 'auto', shelves: 3 }] },
          { zones: [{ kind: 'doors', height: 400, doors: 1, hinge: 'right', mode: 'inset' }, { kind: 'open', height: 'auto', shelves: 2 }] },
        ],
      }),
  }),
  preset({
    id: 'rack-tv-160',
    name: 'Rack TV 160 cm',
    category: 'Living',
    description: 'Rack de tres módulos: dos puertas embutidas y nicho central con repisa.',
    build: () =>
      cabinet({
        width: 1600,
        height: 500,
        depth: 400,
        top: 'between',
        columns: [
          { zones: [{ kind: 'doors', height: 'auto', doors: 1, hinge: 'left', mode: 'inset' }] },
          { zones: [{ kind: 'open', height: 'auto', shelves: 1 }] },
          { zones: [{ kind: 'doors', height: 'auto', doors: 1, hinge: 'right', mode: 'inset' }] },
        ],
      }),
  }),
  preset({
    id: 'rack-tv-cajones-160',
    name: 'Rack TV con 3 cajones',
    category: 'Living',
    description: 'Rack sobre patas con tres cajones embutidos y nichos superiores abiertos.',
    notes: 'Basado en ficha “Rack para televisor” 160 x 60 x 40 cm. Patas de 80 mm no incluidas en el despiece.',
    build: () =>
      cabinet({
        width: 1600,
        height: 600,
        depth: 400,
        top: 'between',
        legs: 80,
        columns: [
          { width: 458, zones: [{ kind: 'drawers', height: 180, count: 1, mode: 'inset' }, { kind: 'open', height: 'auto' }] },
          { zones: [{ kind: 'drawers', height: 180, count: 1, mode: 'inset' }, { kind: 'open', height: 'auto' }] },
          { width: 458, zones: [{ kind: 'drawers', height: 180, count: 1, mode: 'inset' }, { kind: 'open', height: 'auto' }] },
        ],
      }),
  }),
  preset({
    id: 'mesa-centro-90',
    name: 'Mesa de centro con repisa',
    category: 'Living',
    description: 'Mesa de centro con laterales de tablero, repisa inferior a 18 cm y refuerzos traseros.',
    notes: 'Basada en ficha de mesa de centro 90 x 45 x 60 cm.',
    build: () =>
      cabinet({
        width: 900,
        height: 450,
        depth: 600,
        top: 'overlay',
        bottom: false,
        back: false,
        backRails: 80,
        columns: [{ zones: [{ kind: 'open', height: 'auto', shelves: [180] }] }],
      }),
  }),
  preset({
    id: 'mesa-auxiliar-c',
    name: 'Mesa auxiliar en C para sofá',
    category: 'Living',
    description: 'Mesa auxiliar en voladizo que se desliza bajo el sofá, con escuadras de refuerzo y revistero.',
    notes: 'Basada en ficha “Mesa auxiliar para sofá” 45 x 60 x 30 cm. Las escuadras impiden que la cubierta ceda.',
    build: () => cTable({ width: 450, height: 600, depth: 300 }),
  }),
  preset({
    id: 'estacion-mascotas-70',
    name: 'Estación para mascotas',
    category: 'Living',
    description: 'Mueble con nicho para comederos, espacio para juguetes y dos cajones embutidos.',
    notes: 'Basado en ficha “Estación para mascotas” 70 x 60 x 35 cm. El calado decorativo se hace en taller.',
    build: () =>
      cabinet({
        width: 700,
        height: 600,
        depth: 350,
        top: 'between',
        columns: [
          { zones: [{ kind: 'drawers', height: 160, count: 1, mode: 'inset' }, { kind: 'open', height: 'auto' }] },
          { zones: [{ kind: 'open', height: 'auto' }, { kind: 'drawers', height: 160, count: 1, mode: 'inset' }] },
        ],
      }),
  }),
  preset({
    id: 'estanteria-plantas-60',
    name: 'Estantería abierta para plantas',
    category: 'Living',
    description: 'Estantería de cuatro niveles sin trasera, con refuerzos traseros arriba y abajo.',
    notes: 'Basada en ficha “Estantería abierta para plantas” 60 x 120 x 30 cm. Usar melamina RH si va en zona húmeda.',
    build: () =>
      cabinet({ width: 600, height: 1200, depth: 300, top: 'between', back: false, backRails: 60, columns: [{ zones: [{ kind: 'open', height: 'auto', shelves: 2 }] }] }),
  }),

  /* ---------------- Recibidor ---------------- */
  preset({
    id: 'mesa-auxiliar-80',
    name: 'Mesa auxiliar de entrada',
    category: 'Recibidor',
    description: 'Mesa de entrada con estante inferior elevado y nivel intermedio dividido en dos nichos.',
    notes: 'Basada en ficha “Mesa auxiliar” 80 x 50 x 30 cm.',
    build: () =>
      cabinet({
        width: 800,
        height: 500,
        depth: 300,
        top: 'overlay',
        raise: 80,
        back: false,
        backRails: 60,
        columns: [{ zones: [{ kind: 'open', height: 160 }, { kind: 'open', height: 'auto', dividers: 1 }] }],
      }),
  }),
  preset({
    id: 'zapatero-90',
    name: 'Zapatero con puertas 90 cm',
    category: 'Recibidor',
    description: 'Zapatero con tres repisas regulables y dos puertas.',
    build: () =>
      cabinet({ width: 900, height: 900, depth: 350, top: 'between', columns: [{ zones: [{ kind: 'doors', height: 'auto', doors: 2, shelves: 3 }] }] }),
  }),
  preset({
    id: 'zapatero-4-niveles',
    name: 'Zapatero abierto 4 niveles',
    category: 'Recibidor',
    description: 'Zapatero abierto de cuatro niveles con zócalo frontal y refuerzos traseros.',
    notes: 'Basado en ficha “Zapatero vertical de 4 niveles” 60 x 85 x 30 cm.',
    build: () =>
      cabinet({ width: 600, height: 850, depth: 300, top: 'between', plinth: 60, back: false, backRails: 60, columns: [{ zones: [{ kind: 'open', height: 'auto', shelves: 2 }] }] }),
  }),
  preset({
    id: 'banco-zapatero-80',
    name: 'Banco zapatero con cajón',
    category: 'Recibidor',
    description: 'Banco con asiento sobrepuesto, cajón embutido y dos niveles para zapatos.',
    notes: 'Basado en ficha “Banco zapatero” 80 x 50 x 32 cm. Cojín no incluido.',
    build: () =>
      cabinet({
        width: 800,
        height: 500,
        depth: 320,
        top: 'overlay',
        plinth: 60,
        back: false,
        backRails: 60,
        columns: [{ zones: [{ kind: 'open', height: 'auto' }, { kind: 'drawers', height: 130, count: 1, mode: 'inset' }] }],
      }),
  }),

  /* ---------------- Baño ---------------- */
  preset({
    id: 'organizador-bano-60',
    name: 'Organizador de baño 60 cm',
    category: 'Baño',
    description: 'Mueble de baño con repisas abiertas a la izquierda y puerta embutida con repisas a la derecha.',
    notes: 'Basado en ficha “Mueble organizador de baño” 60 x 90 x 30 cm. Melamina resistente a la humedad.',
    build: () =>
      cabinet({
        width: 600,
        height: 900,
        depth: 300,
        top: 'between',
        material: RH,
        columns: [
          { zones: [{ kind: 'open', height: 'auto', shelves: 2 }] },
          { zones: [{ kind: 'doors', height: 'auto', doors: 1, hinge: 'right', mode: 'inset', shelves: 2 }] },
        ],
      }),
  }),
  preset({
    id: 'vanitorio-60',
    name: 'Vanitorio 60 cm',
    category: 'Baño',
    description: 'Mueble lavamanos con dos puertas y repisa baja, sin trasera para dar paso a las instalaciones.',
    notes: 'Travesaños superiores para fijar la cubierta o lavamanos sobrepuesto.',
    build: () =>
      cabinet({
        width: 600,
        height: 650,
        depth: 450,
        top: 'rails',
        material: RH,
        back: false,
        columns: [{ zones: [{ kind: 'doors', height: 'auto', doors: 2, shelves: [200] }] }],
      }),
  }),
];

export const furnitureCategories: FurnitureCategory[] = ['Cocina', 'Dormitorio', 'Living', 'Oficina', 'Baño', 'Recibidor', 'Infantil'];

export function presetPieceCount(preset: FurniturePreset): number {
  return preset.pieces.reduce((sum, piece) => sum + piece.quantity, 0);
}
