const archivos = import.meta.glob('./competencias/*.json', {
  eager: true,
  import: 'default'
});

export const competenciasHistoricas = Object.fromEntries(
  Object.entries(archivos).map(([ruta, archivo]) => {
    const coincidencia = ruta.match(/(\d{4})\.json$/);

    if (!coincidencia || !archivo || !Array.isArray(archivo.partidos)) {
      throw new Error(`El archivo histórico ${ruta} debe incluir una lista "partidos".`);
    }

    return [Number(coincidencia[1]), archivo];
  })
);
