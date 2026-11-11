export const INICIO_PRETEMPORADA_2027 = '2026-11-11';

const fechaComoTexto = (fecha) => {
  if (!fecha) return '';
  if (typeof fecha?.toDate === 'function') return fechaComoTexto(fecha.toDate());
  if (fecha instanceof Date) return fecha.toISOString().slice(0, 10);

  return String(fecha).slice(0, 10);
};

export const obtenerTemporadaCompetencia = (partido) => {
  if (Number(partido?.temporada) === 2027) return 2027;

  const fecha = fechaComoTexto(partido?.fecha);
  if (!fecha) return Number(partido?.temporada) || null;

  if (fecha >= INICIO_PRETEMPORADA_2027) return 2027;
  return Number(fecha.slice(0, 4)) || Number(partido?.temporada) || null;
};

export const obtenerFaseTemporadaCompetencia = (fecha) => (
  fechaComoTexto(fecha) >= INICIO_PRETEMPORADA_2027 ? 'pretemporada' : 'competicion'
);

export const obtenerDatosTemporadaCompetencia = (fecha) => ({
  temporada: obtenerTemporadaCompetencia({ fecha }),
  faseTemporada: obtenerFaseTemporadaCompetencia(fecha)
});
