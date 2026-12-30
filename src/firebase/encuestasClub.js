import { getFunctions, httpsCallable } from 'firebase/functions';
import app from './config';

const gestionarEncuestas = httpsCallable(getFunctions(app), 'manageClubSurveys');

const solicitar = async (accion, datos = {}) => {
  const respuesta = await gestionarEncuestas({ accion, ...datos });
  return respuesta.data;
};

export const listarEncuestasAdmin = () => solicitar('listar-admin');
export const obtenerVotosEncuestaAdmin = (encuestaId, cursor = null) =>
  solicitar('detalle-admin', { encuestaId, cursor });
export const listarEncuestasJugadora = () => solicitar('listar-jugadora');
export const crearEncuestaClub = (titulo, descripcion, tipoEncuesta, opciones, equipoDestino, equipoCandidatas) =>
  solicitar('crear', { titulo, descripcion, tipoEncuesta, opciones, equipoDestino, equipoCandidatas });
export const votarEncuestaClub = (encuestaId, opcionId) =>
  solicitar('votar', { encuestaId, opcionId });
export const cerrarEncuestaClub = (encuestaId) =>
  solicitar('cerrar', { encuestaId });
export const eliminarEncuestaClub = (encuestaId) =>
  solicitar('eliminar', { encuestaId });
