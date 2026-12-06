import { AnimatePresence, motion } from 'motion/react';
import { toast } from '../lib/toast';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BoardDiagram from './BoardDiagram';
import CustomBoardDialog from './CustomBoardDialog';
import CutTable from './CutTable';
import FurnitureCatalog from './FurnitureCatalog';
import ViewerBoundary from './ViewerBoundary';
import { ArrowIcon, CopyIcon, PrintIcon, TrashIcon } from './icons';
import { edgeMetersFor, isValidMeasure, optimizeCuts, type BoardLayout, type CutPiece, type OptimizeResult } from '../lib/cuttingOptimizer';
import { furnitureCatalog, type FurniturePreset } from '../lib/furnitureCatalog';
import { boardFormats, DEFAULT_MATERIAL_ID, defaultMaterials, matchBoardFormat, type Material } from '../lib/materials';
import { formatArea, formatMeters, formatMm, formatNumber, formatPercent } from '../lib/units';

const BoardPreview3D = lazy(() => import('./BoardPreview3D'));

const STORAGE_KEY = 'carpintero:proyecto:v2';
const palette = ['#c98a4b', '#a8743f', '#ddb67a', '#8a5f37', '#c49a63', '#e8cfa0', '#9c6b3f', '#b98b57'];
const initialPreset = furnitureCatalog.find((preset) => preset.id === 'closet-120') ?? furnitureCatalog[0];

type Project = {
  projectName: string;
  materials: Material[];
  pieces: CutPiece[];
};

function clonePieces(pieces: CutPiece[], prefix: string): CutPiece[] {
  return pieces.map((piece) => ({ ...piece, id: `${prefix}-${piece.id}` }));
}

function sanitizePiece(raw: Partial<CutPiece>, index: number): CutPiece {
  const num = (value: unknown, fallback: number) => (typeof value === 'number' ? value : fallback);
  return {
    id: typeof raw.id === 'string' ? raw.id : `p-${Date.now()}-${index}`,
    name: typeof raw.name === 'string' ? raw.name : `Pieza ${index + 1}`,
    length: num(raw.length, 600),
    width: num(raw.width, 300),
    quantity: num(raw.quantity, 1),
    color: typeof raw.color === 'string' ? raw.color : palette[index % palette.length],
    materialId: typeof raw.materialId === 'string' ? raw.materialId : DEFAULT_MATERIAL_ID,
    grain: Boolean(raw.grain),
    edgeLong: num(raw.edgeLong, 0),
    edgeShort: num(raw.edgeShort, 0),
  };
}

function readNumber(value: string): number {
  if (value.trim() === '') return Number.NaN;
  return Number(value.replace(',', '.'));
}

function numberValue(value: number): number | string {
  return Number.isFinite(value) ? value : '';
}

export default function CutPlanner() {
  const [projectName, setProjectName] = useState(initialPreset.name);
  const [materials, setMaterials] = useState<Material[]>(defaultMaterials);
  const [pieces, setPieces] = useState<CutPiece[]>(() => clonePieces(initialPreset.pieces, 'ini'));
  const [hydrated, setHydrated] = useState(false);
  const [printTarget, setPrintTarget] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [customTarget, setCustomTarget] = useState<Material | null>(null);
  const nameOnFocus = useRef('');

  const result: OptimizeResult = useMemo(() => optimizeCuts(pieces, materials), [pieces, materials]);
  const resultRef = useRef(result);
  resultRef.current = result;
  const selectedBoard = result.boards.find((board) => board.key === selectedKey) ?? result.boards[0];
  const usedMaterialIds = useMemo(() => {
    const ids = new Set(pieces.map((piece) => piece.materialId));
    if (!ids.size) ids.add(DEFAULT_MATERIAL_ID);
    return ids;
  }, [pieces]);
  const unplacedIds = useMemo(() => new Set(result.unplaced.map((u) => u.sourceId)), [result.unplaced]);

  // --- Persistencia local ---
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as Partial<Project>;
        if (typeof data.projectName === 'string') setProjectName(data.projectName);
        if (Array.isArray(data.materials)) {
          setMaterials(defaultMaterials.map((base) => ({ ...base, ...data.materials?.find((m) => m.id === base.id) })));
        }
        if (Array.isArray(data.pieces)) {
          setPieces(data.pieces.map(sanitizePiece));
          if (data.pieces.length) toast(`Recuperamos tu proyecto “${data.projectName ?? 'sin nombre'}” guardado en este equipo.`, { tone: 'info' });
        }
      }
    } catch {
      // Datos corruptos: se ignoran y se parte con el proyecto inicial.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const project: Project = { projectName, materials, pieces };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
  }, [hydrated, projectName, materials, pieces]);

  // --- Impresión ---
  const requestPrint = useCallback((target: string) => setPrintTarget(target), []);

  useEffect(() => {
    const onPrintAll = () => {
      if (!resultRef.current.boards.length) {
        toast('Agrega al menos una pieza válida para imprimir el plano.', { tone: 'warning' });
        document.getElementById('planificador')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      requestPrint('all');
    };
    window.addEventListener('carpintero:print', onPrintAll);
    return () => window.removeEventListener('carpintero:print', onPrintAll);
  }, [requestPrint]);

  useEffect(() => {
    if (!printTarget) return;
    document.body.dataset.print = printTarget === 'all' ? 'all' : 'single';
    const done = () => setPrintTarget(null);
    window.addEventListener('afterprint', done, { once: true });
    const timer = window.setTimeout(() => window.print(), 60);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', done);
      delete document.body.dataset.print;
    };
  }, [printTarget]);

  // --- Edición ---
  function updatePiece(id: string, patch: Partial<CutPiece>) {
    setPieces((current) => current.map((piece) => (piece.id === id ? { ...piece, ...patch } : piece)));
  }

  function addPiece() {
    setPieces((current) => [
      ...current,
      {
        id: `p-${Date.now()}`,
        name: `Pieza ${current.length + 1}`,
        length: 600,
        width: 300,
        quantity: 1,
        color: palette[current.length % palette.length],
        materialId: current[current.length - 1]?.materialId ?? DEFAULT_MATERIAL_ID,
        grain: false,
        edgeLong: 0,
        edgeShort: 0,
      },
    ]);
  }

  function duplicatePiece(id: string) {
    setPieces((current) => {
      const index = current.findIndex((piece) => piece.id === id);
      if (index < 0) return current;
      const copy = { ...current[index], id: `p-${Date.now()}`, name: `${current[index].name} (copia)` };
      return [...current.slice(0, index + 1), copy, ...current.slice(index + 1)];
    });
    toast('Pieza duplicada.', { tone: 'success', duration: 2200 });
  }

  function removePiece(id: string) {
    const snapshot = pieces;
    const removed = pieces.find((piece) => piece.id === id);
    setPieces((current) => current.filter((piece) => piece.id !== id));
    toast(`Se eliminó “${removed?.name ?? 'la pieza'}”.`, { action: { label: 'Deshacer', onClick: () => setPieces(snapshot) } });
  }

  function clearPieces() {
    if (!pieces.length) return;
    const snapshot = { pieces, projectName };
    setPieces([]);
    setProjectName('Proyecto nuevo');
    toast('Lista de piezas vaciada.', {
      tone: 'warning',
      action: {
        label: 'Deshacer',
        onClick: () => {
          setPieces(snapshot.pieces);
          setProjectName(snapshot.projectName);
        },
      },
    });
  }

  function updateMaterial(id: string, patch: Partial<Material>) {
    setMaterials((current) => current.map((material) => (material.id === id ? { ...material, ...patch } : material)));
  }

  function commitMaterialName(material: Material, raw: string) {
    const name = raw.trim().replace(/\s+/g, ' ');
    const previous = nameOnFocus.current || material.name;
    if (!name) {
      updateMaterial(material.id, { name: previous });
      toast('La plancha necesita un nombre. Se mantuvo el anterior.', { tone: 'warning' });
      return;
    }
    if (name !== material.name) updateMaterial(material.id, { name });
    if (name !== previous) {
      toast(`Plancha renombrada a “${name}”.`, {
        tone: 'success',
        duration: 3200,
        action: { label: 'Deshacer', onClick: () => updateMaterial(material.id, { name: previous }) },
      });
    }
  }

  function selectFormat(material: Material, value: string) {
    if (value === 'custom') {
      setCustomTarget(material);
      return;
    }
    const format = boardFormats.find((f) => f.label === value);
    if (!format) return;
    updateMaterial(material.id, { boardLength: format.length, boardWidth: format.width, customFormat: false });
    toast(`${material.name}: formato ${format.label} mm.`, { tone: 'success', duration: 2200 });
  }

  function confirmCustomFormat(length: number, width: number) {
    if (!customTarget) return;
    const target = customTarget;
    const snapshot = { boardLength: target.boardLength, boardWidth: target.boardWidth, customFormat: target.customFormat };
    updateMaterial(target.id, { boardLength: length, boardWidth: width, customFormat: true });
    setCustomTarget(null);
    toast(`${target.name}: medida personalizada de ${formatNumber(length)} x ${formatNumber(width)} mm.`, {
      tone: 'success',
      action: { label: 'Deshacer', onClick: () => updateMaterial(target.id, snapshot) },
    });
  }

  function loadPreset(preset: FurniturePreset, mode: 'replace' | 'append') {
    const prefix = `${preset.id}-${Date.now()}`;
    const loaded = clonePieces(preset.pieces, prefix).map((piece) => (mode === 'append' ? { ...piece, name: `${piece.name} · ${preset.name}` } : piece));
    setPieces((current) => (mode === 'replace' ? loaded : [...current, ...loaded]));
    setProjectName((current) => (mode === 'replace' ? preset.name : `${current} + ${preset.name}`));
    const snapshot = { pieces, projectName };
    toast(mode === 'replace' ? `Se cargó “${preset.name}” (${loaded.length} piezas).` : `Se agregaron ${loaded.length} piezas de “${preset.name}”.`, {
      tone: 'success',
      action: {
        label: 'Deshacer',
        onClick: () => {
          setPieces(snapshot.pieces);
          setProjectName(snapshot.projectName);
        },
      },
    });
    document.getElementById('planificador')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const today = hydrated ? new Date().toLocaleDateString('es-CL') : '';
  const isSingle = printTarget !== null && printTarget !== 'all';

  return (
    <>
      <section className="section planner" id="planificador" aria-labelledby="planificador-title">
        <div className="section-head section-head--row">
          <div>
            <span className="eyebrow">Planificador</span>
            <h2 id="planificador-title">Optimiza tu plano de corte</h2>
          </div>
          <label className="project-name">
            <span>Nombre del proyecto</span>
            <input value={projectName} onChange={(event) => setProjectName(event.target.value)} />
          </label>
        </div>

        {/* Paso 1: materiales */}
        <div className="card step">
          <header className="step__head">
            <span className="step__num">1</span>
            <div>
              <h3>Material y plancha</h3>
              <p>El largo de la plancha es el sentido de la veta. El refilado descuenta los cantos de fábrica en todo el perímetro.</p>
            </div>
          </header>
          <div className="material-list">
            {materials
              .filter((material) => usedMaterialIds.has(material.id))
              .map((material) => (
                <div className="material-row" key={material.id}>
                  <label className="material-row__name">
                    Nombre de la plancha
                    <input
                      value={material.name}
                      placeholder="Ej: Pino ensamblado 18 mm"
                      maxLength={60}
                      onFocus={(event) => (nameOnFocus.current = event.target.value)}
                      onChange={(event) => updateMaterial(material.id, { name: event.target.value })}
                      onBlur={(event) => commitMaterialName(material, event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') event.currentTarget.blur();
                      }}
                    />
                  </label>
                  <label>
                    <span className="material-row__format-label">
                      Formato
                      {!matchBoardFormat(material) && (
                        <button type="button" className="link-button" onClick={() => setCustomTarget(material)}>
                          Editar
                        </button>
                      )}
                    </span>
                    <select value={matchBoardFormat(material)?.label ?? 'custom'} onChange={(event) => selectFormat(material, event.target.value)}>
                      {boardFormats.map((format) => (
                        <option key={format.label} value={format.label}>
                          {format.label}
                        </option>
                      ))}
                      <option value="custom">{matchBoardFormat(material) ? 'Personalizado…' : `Personalizado (${formatNumber(material.boardLength)} x ${formatNumber(material.boardWidth)})`}</option>
                    </select>
                  </label>
                  <NumberField label="Largo mm" value={material.boardLength} min={1} onChange={(value) => updateMaterial(material.id, { boardLength: value, customFormat: true })} />
                  <NumberField label="Ancho mm" value={material.boardWidth} min={1} onChange={(value) => updateMaterial(material.id, { boardWidth: value, customFormat: true })} />
                  <NumberField label="Pérdida hoja mm" value={material.kerf} min={0} step={0.1} onChange={(value) => updateMaterial(material.id, { kerf: value })} />
                  <NumberField label="Refilado mm" value={material.edgeTrim} min={0} step={1} onChange={(value) => updateMaterial(material.id, { edgeTrim: value })} />
                </div>
              ))}
          </div>
        </div>

        {/* Paso 2: piezas */}
        <div className="card step">
          <header className="step__head">
            <span className="step__num">2</span>
            <div>
              <h3>Piezas a cortar</h3>
              <p>Medidas en milímetros. Marca “veta” para impedir que la pieza se gire. Canto: lados con tapacanto (largos / anchos).</p>
            </div>
            <div className="step__actions">
              <button type="button" className="btn btn--ghost" onClick={clearPieces}>
                Vaciar
              </button>
              <button type="button" className="btn btn--pill" onClick={addPiece}>
                Agregar pieza
                <ArrowIcon />
              </button>
            </div>
          </header>

          <p className="mobile-hint">Cada pieza: nombre · largo · ancho · cantidad (mm) · veta · material · canto largo/ancho.</p>
          <div className="piece-table" role="table" aria-label="Lista de piezas">
            <div className="piece-row piece-row--head" role="row">
              <span role="columnheader">#</span>
              <span role="columnheader">Nombre</span>
              <span role="columnheader">Largo</span>
              <span role="columnheader">Ancho</span>
              <span role="columnheader">Cant.</span>
              <span role="columnheader">Material</span>
              <span role="columnheader">Veta</span>
              <span role="columnheader">Canto L/A</span>
              <span role="columnheader" className="sr-only">Acciones</span>
            </div>
            <AnimatePresence initial={false}>
              {pieces.map((piece, index) => {
                const badLength = !isValidMeasure(piece.length);
                const badWidth = !isValidMeasure(piece.width);
                const badQty = !(piece.quantity >= 1);
                const doesNotFit = unplacedIds.has(piece.id);
                return (
                  <motion.div
                    className={`piece-row${doesNotFit ? ' has-error' : ''}`}
                    role="row"
                    key={piece.id}
                    layout="position"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <span className="piece-row__label" role="cell">
                      <span className="swatch" style={{ background: piece.color }} aria-hidden="true" />
                      {index + 1}
                    </span>
                    <input role="cell" aria-label={`Nombre pieza ${index + 1}`} value={piece.name} onChange={(event) => updatePiece(piece.id, { name: event.target.value })} />
                    <input
                      role="cell"
                      aria-label={`Largo pieza ${index + 1} en mm`}
                      aria-invalid={badLength || doesNotFit}
                      type="number"
                      inputMode="decimal"
                      min={1}
                      value={numberValue(piece.length)}
                      onChange={(event) => updatePiece(piece.id, { length: readNumber(event.target.value) })}
                    />
                    <input
                      role="cell"
                      aria-label={`Ancho pieza ${index + 1} en mm`}
                      aria-invalid={badWidth || doesNotFit}
                      type="number"
                      inputMode="decimal"
                      min={1}
                      value={numberValue(piece.width)}
                      onChange={(event) => updatePiece(piece.id, { width: readNumber(event.target.value) })}
                    />
                    <input
                      role="cell"
                      aria-label={`Cantidad pieza ${index + 1}`}
                      aria-invalid={badQty}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={numberValue(piece.quantity)}
                      onChange={(event) => updatePiece(piece.id, { quantity: readNumber(event.target.value) })}
                    />
                    <select role="cell" aria-label={`Material pieza ${index + 1}`} value={piece.materialId} onChange={(event) => updatePiece(piece.id, { materialId: event.target.value })}>
                      {materials.map((material) => (
                        <option key={material.id} value={material.id}>
                          {material.name}
                        </option>
                      ))}
                    </select>
                    <label className="toggle" role="cell" title="Bloquear rotación por veta">
                      <input type="checkbox" checked={piece.grain} onChange={(event) => updatePiece(piece.id, { grain: event.target.checked })} />
                      <span className="sr-only">Veta pieza {index + 1}</span>
                    </label>
                    <span className="edge-select" role="cell">
                      <select aria-label={`Cantos largos pieza ${index + 1}`} value={piece.edgeLong} onChange={(event) => updatePiece(piece.id, { edgeLong: Number(event.target.value) })}>
                        {[0, 1, 2].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                      <select aria-label={`Cantos anchos pieza ${index + 1}`} value={piece.edgeShort} onChange={(event) => updatePiece(piece.id, { edgeShort: Number(event.target.value) })}>
                        {[0, 1, 2].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </span>
                    <span className="piece-row__actions" role="cell">
                      <button className="icon-button" type="button" title="Duplicar pieza" aria-label={`Duplicar ${piece.name}`} onClick={() => duplicatePiece(piece.id)}>
                        <CopyIcon />
                      </button>
                      <button className="icon-button" type="button" title="Quitar pieza" aria-label={`Quitar ${piece.name}`} onClick={() => removePiece(piece.id)}>
                        <TrashIcon />
                      </button>
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {!pieces.length && <p className="empty">Sin piezas. Agrega una o carga un diseño del catálogo.</p>}
          </div>
        </div>

        {/* Paso 3: resultados */}
        <div className="results" aria-live="polite">
          <header className="step__head step__head--bare">
            <span className="step__num">3</span>
            <div>
              <h3>Resultado</h3>
              <p>Cortes guillotina, aptos para escuadradora o seccionadora. Se prueban varias estrategias y se elige la que usa menos planchas.</p>
            </div>
            <div className="step__actions">
              <button type="button" className="btn btn--pill" onClick={() => requestPrint('all')} disabled={!result.boards.length}>
                Imprimir todas
                <span className="btn__icon">
                  <PrintIcon />
                </span>
              </button>
            </div>
          </header>

          <div className="kpis">
            <Kpi value={String(result.totals.boards)} label={result.totals.boards === 1 ? 'plancha' : 'planchas'} />
            <Kpi value={String(result.totals.pieces)} label="piezas ubicadas" />
            <Kpi value={formatPercent(result.totals.usage)} label="aprovechamiento" />
            <Kpi value={formatArea(result.totals.totalArea - result.totals.usedArea)} label="sobrante" />
            <Kpi value={formatMeters(result.totals.edgeMeters)} label="tapacanto" />
          </div>

          {(result.unplaced.length > 0 || result.warnings.length > 0) && (
            <div className="alert" role="alert">
              <strong>Revisa estas piezas</strong>
              <ul>
                {result.unplaced.map((u) => (
                  <li key={u.sourceId}>
                    #{u.label} {u.name} ({formatNumber(u.length)} x {formatNumber(u.width)} mm, {u.quantity} u.): {u.reason}
                  </li>
                ))}
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          {result.boards.length > 0 && (
            <div className="card viewer">
              <div className="viewer__head">
                <div>
                  <span className="eyebrow eyebrow--plain">Vista 3D</span>
                  <h3>
                    Plancha {selectedBoard?.index} · {selectedBoard?.materialName}
                  </h3>
                </div>
                <div className="chips chips--small" role="tablist" aria-label="Elegir plancha para la vista 3D">
                  {result.boards.map((board) => (
                    <button
                      key={board.key}
                      type="button"
                      role="tab"
                      aria-selected={board.key === selectedBoard?.key}
                      className={board.key === selectedBoard?.key ? 'chip is-active' : 'chip'}
                      onClick={() => setSelectedKey(board.key)}
                    >
                      {board.index}
                    </button>
                  ))}
                </div>
              </div>
              <div className="viewer__canvas">
                {hydrated && selectedBoard ? (
                  <ViewerBoundary>
                    <Suspense fallback={<div className="viewer__loading">Cargando vista 3D…</div>}>
                      <BoardPreview3D board={selectedBoard} />
                    </Suspense>
                  </ViewerBoundary>
                ) : (
                  <div className="viewer__loading">Cargando vista 3D…</div>
                )}
              </div>
            </div>
          )}

          <div className="print-area">
            <SummarySheet result={result} pieces={pieces} materials={materials} projectName={projectName} date={today} hidden={isSingle} />
            {result.boards.map((board) => (
              <BoardSheet
                key={board.key}
                board={board}
                total={result.boards.length}
                projectName={projectName}
                date={today}
                hidden={isSingle && printTarget !== board.key}
                onPrint={() => requestPrint(board.key)}
              />
            ))}
          </div>
        </div>
      </section>

      <CustomBoardDialog material={customTarget} onCancel={() => setCustomTarget(null)} onConfirm={confirmCustomFormat} />

      <FurnitureCatalog onLoadPreset={loadPreset} />
    </>
  );
}

function NumberField({ label, value, onChange, min, step = 1 }: { label: string; value: number; onChange: (value: number) => void; min?: number; step?: number }) {
  return (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        value={numberValue(value)}
        min={min}
        step={step}
        aria-invalid={!Number.isFinite(value) || (min !== undefined && value < min)}
        onChange={(event) => onChange(readNumber(event.target.value))}
      />
    </label>
  );
}

function Kpi({ value, label }: { value: string; label: string }) {
  return (
    <div className="kpi">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

type SheetProps = {
  board: BoardLayout;
  total: number;
  projectName: string;
  date: string;
  hidden: boolean;
  onPrint: () => void;
};

function BoardSheet({ board, total, projectName, date, hidden, onPrint }: SheetProps) {
  return (
    <article className={`board-sheet card${hidden ? ' no-print' : ''}`} aria-labelledby={`board-${board.key}`}>
      <div className="print-header">
        <strong>{projectName || 'Proyecto'}</strong>
        <span>
          Plancha {board.index} de {total} · {date}
        </span>
      </div>
      <header className="board-sheet__head">
        <div>
          <span className="eyebrow eyebrow--plain">
            Plancha {board.index} de {total}
          </span>
          <h3 id={`board-${board.key}`}>
            {board.materialName} · {formatNumber(board.length)} x {formatNumber(board.width)} mm
          </h3>
          <p>
            Pérdida de hoja {formatMm(board.kerf)} · refilado {formatMm(board.edgeTrim)} · {board.pieces.length} piezas · uso {formatPercent(board.usage)}
          </p>
        </div>
        <button type="button" className="btn btn--ghost no-print" onClick={onPrint}>
          <PrintIcon />
          Imprimir plancha
        </button>
      </header>
      <div className="board-sheet__body">
        <div className="board-sheet__diagram">
          <BoardDiagram board={board} />
          <p className="legend">
            Cotas en mm · ↻ pieza girada · zona rayada = sobrante · línea punteada = refilado
          </p>
        </div>
        <CutTable board={board} />
      </div>
    </article>
  );
}

type SummaryProps = {
  result: OptimizeResult;
  pieces: CutPiece[];
  materials: Material[];
  projectName: string;
  date: string;
  hidden: boolean;
};

function SummarySheet({ result, pieces, materials, projectName, date, hidden }: SummaryProps) {
  const groups = result.totals.byMaterial;
  if (!groups.length) return null;

  return (
    <details className={`summary-sheet card${hidden ? ' no-print' : ''}`} open>
      <summary>
        <span className="eyebrow eyebrow--plain">Resumen</span>
        <h3>Lista de cortes por material</h3>
      </summary>
      <div className="print-header">
        <strong>{projectName || 'Proyecto'}</strong>
        <span>Resumen general · {date}</span>
      </div>
      {groups.map((group) => {
        const rows = pieces
          .map((piece, index) => ({ piece, label: index + 1 }))
          .filter(({ piece }) => piece.materialId === group.materialId && isValidMeasure(piece.length) && isValidMeasure(piece.width) && piece.quantity >= 1);
        const material = materials.find((m) => m.id === group.materialId);
        return (
          <div className="summary-group" key={group.materialId}>
            <h4>
              {group.materialName}: {group.boards} plancha{group.boards === 1 ? '' : 's'} de {material ? `${formatNumber(material.boardLength)} x ${formatNumber(material.boardWidth)} mm` : ''} · uso{' '}
              {formatPercent(group.totalArea ? group.usedArea / group.totalArea : 0)} · tapacanto {formatMeters(group.edgeMeters)}
            </h4>
            <table className="cut-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Pieza</th>
                  <th scope="col" className="num">Largo</th>
                  <th scope="col" className="num">Ancho</th>
                  <th scope="col" className="num">Cant.</th>
                  <th scope="col">Veta</th>
                  <th scope="col">Canto</th>
                  <th scope="col" className="num">Canto m</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ piece, label }) => (
                  <tr key={piece.id}>
                    <td>
                      <span className="swatch" style={{ background: piece.color }} aria-hidden="true" />
                      {label}
                    </td>
                    <td>{piece.name}</td>
                    <td className="num">{formatNumber(piece.length)}</td>
                    <td className="num">{formatNumber(piece.width)}</td>
                    <td className="num">{Math.floor(piece.quantity)}</td>
                    <td>{piece.grain ? 'Sí' : '—'}</td>
                    <td>{piece.edgeLong || piece.edgeShort ? `${piece.edgeLong}L ${piece.edgeShort}A` : '—'}</td>
                    <td className="num">{piece.edgeLong || piece.edgeShort ? formatNumber(Math.round(edgeMetersFor(piece) * Math.floor(piece.quantity) * 100) / 100) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </details>
  );
}
