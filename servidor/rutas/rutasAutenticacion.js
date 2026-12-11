import express from 'express';
import { verificarSesion } from '../intermediarios/verificarSesion.js';
import {
  registrarEmpresa,
  iniciarSesionEmpresa,
  obtenerPerfilEmpresa,
  actualizarClavesApi
} from '../controladores/controladorAutenticacion.js';

const enrutadorAutenticacion = express.Router();

enrutadorAutenticacion.post('/registrar', registrarEmpresa);
enrutadorAutenticacion.post('/iniciar-sesion', iniciarSesionEmpresa);
enrutadorAutenticacion.get('/perfil', verificarSesion, obtenerPerfilEmpresa);
enrutadorAutenticacion.put('/claves-api', verificarSesion, actualizarClavesApi);

export default enrutadorAutenticacion;
