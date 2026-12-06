import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Material } from '../lib/materials';
import { formatNumber } from '../lib/units';
import { ArrowIcon } from './icons';

type Props = {
  /** Material a editar; null cierra el modal. */
  material: Material | null;
  onCancel: () => void;
  onConfirm: (length: number, width: number) => void;
};

const MAX_MM = 6000;

function parse(value: string): number {
  if (value.trim() === '') return Number.NaN;
  return Number(value.replace(',', '.'));
}

/** Modal para confirmar una medida de plancha personalizada (largo x ancho en mm). */
export default function CustomBoardDialog({ material, onCancel, onConfirm }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (material) {
      setLength(String(material.boardLength));
      setWidth(String(material.boardWidth));
      setTouched(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [material]);

  const L = parse(length);
  const W = parse(width);
  const lengthError = !(L > 0) ? 'Ingresa el largo.' : L > MAX_MM ? `Máximo ${formatNumber(MAX_MM)} mm.` : '';
  const widthError = !(W > 0) ? 'Ingresa el ancho.' : W > MAX_MM ? `Máximo ${formatNumber(MAX_MM)} mm.` : '';
  const swapped = !lengthError && !widthError && W > L;

  function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (lengthError || widthError) return;
    // El largo siempre es el lado mayor (sentido de la veta).
    onConfirm(Math.max(L, W), Math.min(L, W));
  }

  return (
    <dialog ref={dialogRef} className="preset-dialog form-dialog" onClose={onCancel} aria-labelledby="custom-board-title">
      {material && (
        <form className="form-dialog__inner" onSubmit={submit} noValidate>
          <header className="preset-dialog__head">
            <div>
              <span className="eyebrow eyebrow--plain">Medida personalizada</span>
              <h3 id="custom-board-title">{material.name || 'Plancha sin nombre'}</h3>
              <p>Ingresa la medida real de la plancha que vas a usar. El largo es el sentido de la veta.</p>
            </div>
            <button type="button" className="icon-button" onClick={onCancel} aria-label="Cerrar">
              ×
            </button>
          </header>

          <div className="form-dialog__fields">
            <label>
              Largo (mm)
              <input
                type="number"
                inputMode="decimal"
                min={1}
                autoFocus
                value={length}
                aria-invalid={touched && Boolean(lengthError)}
                onChange={(event) => setLength(event.target.value)}
              />
              {touched && lengthError && <small className="field-error">{lengthError}</small>}
            </label>
            <label>
              Ancho (mm)
              <input
                type="number"
                inputMode="decimal"
                min={1}
                value={width}
                aria-invalid={touched && Boolean(widthError)}
                onChange={(event) => setWidth(event.target.value)}
              />
              {touched && widthError && <small className="field-error">{widthError}</small>}
            </label>
          </div>
          {swapped && <p className="note">El ancho es mayor que el largo: se guardará como {formatNumber(W)} x {formatNumber(L)} mm.</p>}

          <div className="preset-dialog__actions">
            <button type="button" className="btn btn--ghost" onClick={onCancel}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--pill">
              Usar esta medida
              <ArrowIcon />
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
