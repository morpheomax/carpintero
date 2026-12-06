import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { furnitureCatalog, furnitureCategories, presetPieceCount, type FurniturePreset } from '../lib/furnitureCatalog';
import { defaultMaterials } from '../lib/materials';
import { formatNumber } from '../lib/units';
import FurnitureElevation from './FurnitureElevation';
import { ArrowIcon } from './icons';
import ViewerBoundary from './ViewerBoundary';

const FurnitureViewer3D = lazy(() => import('./FurnitureViewer3D'));

const noteTopics = ['Estructura', 'Repisas', 'Cajones', 'Puertas', 'Herrajes'] as const;

type Props = {
  onLoadPreset: (preset: FurniturePreset, mode: 'replace' | 'append') => void;
};

const materialName = (id: string) => defaultMaterials.find((m) => m.id === id)?.name ?? id;

export default function FurnitureCatalog({ onLoadPreset }: Props) {
  const [category, setCategory] = useState<string>('Todos');
  const [detail, setDetail] = useState<FurniturePreset | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const visible = category === 'Todos' ? furnitureCatalog : furnitureCatalog.filter((preset) => preset.category === category);
  const usedCategories = furnitureCategories.filter((c) => furnitureCatalog.some((preset) => preset.category === c));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (detail && !dialog.open) dialog.showModal();
    if (!detail && dialog.open) dialog.close();
  }, [detail]);

  function load(preset: FurniturePreset, mode: 'replace' | 'append') {
    onLoadPreset(preset, mode);
    setDetail(null);
  }

  return (
    <section className="section catalog" id="catalogo" aria-labelledby="catalogo-title">
      <div className="section-head">
        <span className="eyebrow">Diseños predefinidos</span>
        <h2 id="catalogo-title">Catálogo de muebles listos para cortar</h2>
        <p>
          {furnitureCatalog.length} muebles con despiece calculado para tablero de 18 mm, traseras en HDF de 3 mm, holguras de correderas y luces de puertas.
          Carga uno y ajusta las medidas a tu proyecto.
        </p>
      </div>

      <div className="chips" role="tablist" aria-label="Filtrar por categoría">
        {['Todos', ...usedCategories].map((c) => (
          <button key={c} type="button" role="tab" aria-selected={category === c} className={category === c ? 'chip is-active' : 'chip'} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>

      <div className="catalog-grid">
        {visible.map((preset) => (
          <article className="catalog-card" key={preset.id}>
            <button type="button" className="catalog-card__media" onClick={() => setDetail(preset)} aria-label={`Ver detalle de ${preset.name}`}>
              <FurnitureElevation preset={preset} />
            </button>
            <div className="catalog-card__body">
              <span className="eyebrow eyebrow--plain">{preset.category}</span>
              <h3>{preset.name}</h3>
              <p className="catalog-card__dims">
                {formatNumber(preset.dimensions.width / 10)} x {formatNumber(preset.dimensions.height / 10)} x {formatNumber(preset.dimensions.depth / 10)} cm · {presetPieceCount(preset)} piezas
              </p>
              <p>{preset.description}</p>
            </div>
            <div className="catalog-card__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDetail(preset)}>
                Despiece
              </button>
              <button type="button" className="btn btn--pill" onClick={() => load(preset, 'replace')}>
                Usar diseño
                <ArrowIcon />
              </button>
            </div>
          </article>
        ))}
      </div>

      <dialog ref={dialogRef} className="preset-dialog" onClose={() => setDetail(null)} aria-labelledby="preset-dialog-title">
        {detail && (
          <div className="preset-dialog__inner">
            <header className="preset-dialog__head">
              <div>
                <span className="eyebrow eyebrow--plain">{detail.category}</span>
                <h3 id="preset-dialog-title">{detail.name}</h3>
                <p>{detail.description}</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setDetail(null)} aria-label="Cerrar">
                ×
              </button>
            </header>
            <div className="furniture-preview">
              <ViewerBoundary>
                <Suspense fallback={<div className="viewer__loading">Cargando maqueta 3D…</div>}>
                  <FurnitureViewer3D preset={detail} />
                </Suspense>
              </ViewerBoundary>
            </div>
            <div className="preset-dialog__grid">
              <div className="preset-dialog__visual">
                <FurnitureElevation preset={detail} />
                {detail.assembly.notes.length > 0 && (
                  <div className="assembly-notes">
                    <h4>Armado y posiciones</h4>
                    {noteTopics.map((topic) => {
                      const items = detail.assembly.notes.filter((n) => n.topic === topic);
                      if (!items.length) return null;
                      return (
                        <div key={topic} className="assembly-notes__group">
                          <h5>{topic}</h5>
                          <ul>
                            {items.map((n, i) => (
                              <li key={i}>{n.text}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div>
                <table className="cut-table">
                  <caption className="sr-only">Despiece de {detail.name}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Pieza</th>
                      <th scope="col" className="num">Largo</th>
                      <th scope="col" className="num">Ancho</th>
                      <th scope="col" className="num">Cant.</th>
                      <th scope="col">Material</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.pieces.map((piece) => (
                      <tr key={piece.id}>
                        <td>
                          <span className="swatch" style={{ background: piece.color }} aria-hidden="true" />
                          {piece.name}
                        </td>
                        <td className="num">{formatNumber(piece.length)}</td>
                        <td className="num">{formatNumber(piece.width)}</td>
                        <td className="num">{piece.quantity}</td>
                        <td>{materialName(piece.materialId)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {detail.notes && <p className="note">{detail.notes}</p>}
                <p className="note">Medidas en milímetros. Verifica espesor real del tablero, correderas y bisagras antes de cortar.</p>
                <div className="preset-dialog__actions">
                  <button type="button" className="btn btn--ghost" onClick={() => load(detail, 'append')}>
                    Agregar a mi lista
                  </button>
                  <button type="button" className="btn btn--pill" onClick={() => load(detail, 'replace')}>
                    Reemplazar lista
                    <ArrowIcon />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
