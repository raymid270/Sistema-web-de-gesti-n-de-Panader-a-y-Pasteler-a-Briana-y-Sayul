import { Link, Outlet } from 'react-router-dom';
import { useBusinessSettings } from '../features/catalogo/hooks/use-business-settings';

export function MainLayout() {
  const business = useBusinessSettings();
  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="topbar">
        <Link className="brand" to="/" aria-label="Briana y Sayul, inicio">
          <span className="brand-mark" aria-hidden="true">BS</span>
          <span>{business.nombreComercial.split(' ').slice(0, 3).join(' ')} <b>{business.nombreComercial.split(' ').slice(3).join(' ')}</b></span>
        </Link>
        <nav aria-label="Navegación principal">
          <a href="#historia">Nuestra historia</a>
          <a href="#productos">Productos</a>
          <a href="#locales">Visítanos</a>
        </nav>
        <a className="top-cta" href="#productos">Ver productos <span aria-hidden="true">↗</span></a>
      </header>
      <div id="contenido"><Outlet /></div>
      <footer>
        <span>{business.nombreComercial}</span>
        <span>Con cariño, desde 1998.</span>
        <span>Arequipa · Perú</span>
        <Link className="admin-footer-link" to="/admin">Administrar tienda</Link>
      </footer>
    </>
  );
}
