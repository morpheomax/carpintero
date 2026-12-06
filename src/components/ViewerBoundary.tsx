import { Component, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

type State = { failed: boolean };

/**
 * Aísla las vistas 3D: si Three.js no carga (módulo no disponible, WebGL desactivado,
 * error de red), solo se reemplaza la vista 3D y el resto del planificador sigue funcionando.
 */
export default class ViewerBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('Vista 3D no disponible:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="viewer__loading viewer__error" role="status">
        <p>No se pudo cargar la vista 3D. El plano 2D y las tablas siguen disponibles.</p>
        <button type="button" className="btn btn--ghost" onClick={() => window.location.reload()}>
          Reintentar
        </button>
      </div>
    );
  }
}
