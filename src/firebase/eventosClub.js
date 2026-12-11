import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  updateDoc
} from 'firebase/firestore';
import { db } from './config';

const COLECCION_EVENTOS_CLUB = 'eventosClub';
const EQUIPOS_VALIDOS = ['ascenso', 'escuela', 'serieC'];

const fechaComoTexto = (fecha) => {
  if (typeof fecha === 'string') return fecha.slice(0, 10);
  if (fecha?.toDate) return fecha.toDate().toISOString().slice(0, 10);
  return new Date(fecha).toISOString().slice(0, 10);
};

export const obtenerEventosClub = async () => {
  const snapshot = await getDocs(collection(db, COLECCION_EVENTOS_CLUB));
  return snapshot.docs
    .map((documento) => ({ id: documento.id, ...documento.data() }))
    .sort((a, b) => fechaComoTexto(a.fecha).localeCompare(fechaComoTexto(b.fecha)));
};

export const guardarEventoClub = async (datos, id = null) => {
  const equipos = [...new Set(Array.isArray(datos.equipos) ? datos.equipos : [])]
    .filter((equipo) => EQUIPOS_VALIDOS.includes(equipo));
  if (!datos.titulo?.trim() || !datos.fecha || equipos.length === 0) {
    throw new Error('Completa el título, la fecha y selecciona al menos un equipo.');
  }

  const evento = {
    titulo: datos.titulo.trim(),
    descripcion: (datos.descripcion || '').trim(),
    fecha: fechaComoTexto(datos.fecha),
    hora: datos.hora || '',
    tipo: datos.tipo === 'aniversario' ? 'aniversario' : 'evento',
    equipos,
    lugar: (datos.lugar || '').trim(),
    repeticionAnual: datos.tipo === 'aniversario' && datos.repeticionAnual === true,
    updatedAt: new Date()
  };

  if (id) {
    await updateDoc(doc(db, COLECCION_EVENTOS_CLUB, id), evento);
    return id;
  }

  const documento = await addDoc(collection(db, COLECCION_EVENTOS_CLUB), {
    ...evento,
    createdAt: new Date()
  });
  return documento.id;
};

export const eliminarEventoClub = async (id) => {
  await deleteDoc(doc(db, COLECCION_EVENTOS_CLUB, id));
};

export const obtenerFechaEventoClubEnAnio = (evento, anio) => {
  const [anioBase, mes, dia] = fechaComoTexto(evento.fecha).split('-').map(Number);
  const anioEvento = evento.repeticionAnual ? anio : anioBase;
  const ultimoDiaMes = new Date(anioEvento, mes, 0).getDate();
  return new Date(anioEvento, mes - 1, Math.min(dia, ultimoDiaMes), 12);
};

export const obtenerProximaFechaEventoClub = (evento, hoy = new Date()) => {
  const fechaBase = obtenerFechaEventoClubEnAnio(evento, hoy.getFullYear());
  fechaBase.setHours(0, 0, 0, 0);
  const hoySinHora = new Date(hoy);
  hoySinHora.setHours(0, 0, 0, 0);

  if (evento.repeticionAnual && fechaBase < hoySinHora) {
    return obtenerFechaEventoClubEnAnio(evento, hoy.getFullYear() + 1);
  }

  return fechaBase;
};
