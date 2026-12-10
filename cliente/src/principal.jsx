import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos.css';
import { ProveedorTema } from './contextos/ContextoTema.jsx';
import { ProveedorSesion } from './contexto/ContextoSesion.jsx';
import Aplicacion from './Aplicacion.jsx';

createRoot(document.getElementById('raiz')).render(
  <StrictMode>
    <ProveedorTema>
      <ProveedorSesion>
        <Aplicacion />
      </ProveedorSesion>
    </ProveedorTema>
  </StrictMode>
);
