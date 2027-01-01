import { getFunctions, httpsCallable } from 'firebase/functions';
import app from './config';

const gestionarPagos = httpsCallable(getFunctions(app), 'manageMonthlyPayments');

const solicitar = async (accion, datos = {}) => {
  const respuesta = await gestionarPagos({ accion, ...datos });
  return respuesta.data;
};

export const obtenerMesActualMensualidad = (fecha = new Date()) => {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit'
  }).formatToParts(fecha);
  const anio = partes.find((parte) => parte.type === 'year')?.value;
  const mes = partes.find((parte) => parte.type === 'month')?.value;

  if (!anio || !mes) {
    throw new Error('No se pudo determinar el mes actual para los pagos.');
  }

  return `${anio}-${mes}`;
};

export const obtenerJugadorasYPagosMensuales = (mes) =>
  solicitar('listar-admin', { mes });

export const guardarPagoMensualidad = async ({ mes, jugadora, estado }) => {
  await solicitar('actualizar-admin', {
    mes,
    jugadoraId: jugadora.id,
    estado
  });
};

export const actualizarHabilitacionPago = ({ jugadora, habilitada }) =>
  solicitar('actualizar-habilitacion-admin', {
    jugadoraId: jugadora.id,
    habilitada
  });

export const obtenerEstadoPagoJugadora = async () =>
  solicitar('estado-jugadora');
