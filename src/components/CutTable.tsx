import { edgeMetersFor, type BoardLayout, type PlacedPiece } from '../lib/cuttingOptimizer';
import { formatArea, formatMeters, formatNumber, formatPercent } from '../lib/units';

type Row = {
  label: number;
  name: string;
  length: number;
  width: number;
  count: number;
  rotated: number;
  grain: boolean;
  edges: string;
  edgeMeters: number;
  color: string;
};

export function groupPieces(pieces: PlacedPiece[]): Row[] {
  const rows = new Map<string, Row>();
  for (const piece of pieces) {
    const key = `${piece.sourceId}`;
    const row = rows.get(key);
    if (row) {
      row.count += 1;
      row.rotated += piece.rotated ? 1 : 0;
      row.edgeMeters += edgeMetersFor(piece);
      continue;
    }
    rows.set(key, {
      label: piece.label,
      name: piece.name,
      length: piece.length,
      width: piece.width,
      count: 1,
      rotated: piece.rotated ? 1 : 0,
      grain: piece.grain,
      edges: edgeLabel(piece.edgeLong, piece.edgeShort),
      edgeMeters: edgeMetersFor(piece),
      color: piece.color,
    });
  }
  return [...rows.values()].sort((a, b) => a.label - b.label);
}

function edgeLabel(long: number, short: number): string {
  if (!long && !short) return '—';
  return `${long}L ${short}A`;
}

export default function CutTable({ board }: { board: BoardLayout }) {
  const rows = groupPieces(board.pieces);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const edges = rows.reduce((sum, row) => sum + row.edgeMeters, 0);

  return (
    <table className="cut-table">
      <caption className="sr-only">Cortes de la plancha {board.index}</caption>
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">Pieza</th>
          <th scope="col" className="num">Largo</th>
          <th scope="col" className="num">Ancho</th>
          <th scope="col" className="num">Cant.</th>
          <th scope="col">Giro</th>
          <th scope="col">Canto</th>
          <th scope="col" className="num">Canto m</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <td>
              <span className="swatch" style={{ background: row.color }} aria-hidden="true" />
              {row.label}
            </td>
            <td>
              {row.name}
              {row.grain && <span className="tag">veta</span>}
            </td>
            <td className="num">{formatNumber(row.length)}</td>
            <td className="num">{formatNumber(row.width)}</td>
            <td className="num">{row.count}</td>
            <td>{row.rotated ? (row.rotated === row.count ? 'Sí' : `${row.rotated}/${row.count}`) : 'No'}</td>
            <td>{row.edges}</td>
            <td className="num">{row.edgeMeters ? formatNumber(Math.round(row.edgeMeters * 100) / 100) : '—'}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={4}>
            Uso {formatPercent(board.usage)} · usado {formatArea(board.usedArea)} · sobrante {formatArea(board.wasteArea)}
          </td>
          <td className="num">{total}</td>
          <td colSpan={2} />
          <td className="num">{edges ? formatMeters(edges) : '—'}</td>
        </tr>
      </tfoot>
    </table>
  );
}
