<template>
  <section class="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
    <header class="bg-linear-to-r from-primary-dark via-primary to-primary-dark p-6 text-white sm:p-8">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-3">
          <div class="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/20">
            <CurrencyDollarIcon class="size-6" aria-hidden="true" />
          </div>
          <div>
            <h2 class="text-2xl font-black text-balance sm:text-3xl">Control de mensualidades</h2>
            <p class="mt-1 text-sm text-white/85">{{ mesActualTexto }}</p>
          </div>
        </div>
        <p class="max-w-sm text-sm text-pretty text-white/85">
          Marca quién pagó este mes. El estado de pago se reinicia el día 1; la habilitación manual se mantiene hasta que la cambies.
        </p>
      </div>
    </header>

    <div class="space-y-6 p-4 sm:p-6">
      <div
        v-if="errorCarga"
        class="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
        role="alert"
      >
        <p>{{ errorCarga }}</p>
        <button
          type="button"
          class="min-h-11 shrink-0 rounded-lg border border-red-300 bg-white px-4 font-bold text-red-900 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          @click="cargarDatos"
        >
          Reintentar
        </button>
      </div>

      <template v-else>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <article class="rounded-xl border border-gray-200 bg-gray-50 p-4">
            <p class="text-sm font-bold text-gray-600">Jugadoras</p>
            <p class="mt-1 text-2xl font-black tabular-nums text-gray-950">{{ jugadoras.length }}</p>
          </article>
          <article class="rounded-xl border border-gray-200 bg-white p-4">
            <p class="text-sm font-bold text-gray-600">Habilitadas</p>
            <p class="mt-1 text-2xl font-black tabular-nums text-gray-950">{{ jugadorasHabilitadas.length }}</p>
          </article>
          <article class="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p class="text-sm font-bold text-emerald-900">Pagado</p>
            <p class="mt-1 text-2xl font-black tabular-nums text-emerald-950">{{ totalPorEstado.pagado }}</p>
          </article>
          <article class="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p class="text-sm font-bold text-amber-950">Pendiente</p>
            <p class="mt-1 text-2xl font-black tabular-nums text-amber-950">{{ totalPorEstado.pendiente }}</p>
          </article>
          <article class="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p class="text-sm font-bold text-blue-900">Aplazado</p>
            <p class="mt-1 text-2xl font-black tabular-nums text-blue-950">{{ totalPorEstado.aplazado }}</p>
          </article>
          <article class="rounded-xl border border-red-200 bg-red-50 p-4">
            <p class="text-sm font-bold text-red-900">Atrasado</p>
            <p class="mt-1 text-2xl font-black tabular-nums text-red-950">{{ totalPorEstado.atrasado }}</p>
          </article>
        </div>

        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <fieldset class="min-w-0">
            <legend class="mb-2 text-sm font-bold text-gray-800">Filtrar por equipo</legend>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="filtro in filtrosEquipo"
                :key="filtro.id"
                type="button"
                :aria-pressed="equipoSeleccionado === filtro.id"
                :class="[
                  'min-h-11 rounded-full border px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  equipoSeleccionado === filtro.id
                    ? 'border-primary-dark bg-primary-dark text-white'
                    : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-50'
                ]"
                @click="equipoSeleccionado = filtro.id"
              >
                {{ filtro.label }}
              </button>
            </div>
          </fieldset>

          <label class="block w-full lg:max-w-sm">
            <span class="mb-2 block text-sm font-bold text-gray-800">Buscar jugadora</span>
            <span class="relative block">
              <MagnifyingGlassIcon class="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-gray-500" aria-hidden="true" />
              <input
                v-model="busqueda"
                type="search"
                class="min-h-11 w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-3 text-base text-gray-950 placeholder:text-gray-500 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Nombre o apellido"
              />
            </span>
          </label>
        </div>

        <div v-if="cargando" class="space-y-3" role="status" aria-label="Cargando jugadoras">
          <div v-for="n in 5" :key="n" class="h-20 rounded-xl bg-gray-100"></div>
        </div>

        <div
          v-else-if="jugadorasFiltradas.length === 0"
          class="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-5 py-10 text-center"
        >
          <p class="font-bold text-gray-900">No hay jugadoras para mostrar.</p>
          <p class="mt-1 text-sm text-gray-600">
            {{ jugadoras.length ? 'Prueba con otro filtro o búsqueda.' : 'No se encontraron jugadoras en Ascenso, Serie C o Escuela.' }}
          </p>
          <button
            type="button"
            class="mt-4 min-h-11 rounded-lg border border-gray-300 bg-white px-4 font-bold text-gray-800 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            @click="jugadoras.length ? limpiarFiltros() : cargarDatos()"
          >
            {{ jugadoras.length ? 'Limpiar filtros' : 'Volver a cargar' }}
          </button>
        </div>

        <ul v-else class="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200">
          <li
            v-for="jugadora in jugadorasFiltradas"
            :key="jugadora.id"
            :class="['p-4 sm:px-5', !estaHabilitada(jugadora) && 'bg-gray-50']"
          >
            <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div :class="['min-w-0', !estaHabilitada(jugadora) && 'opacity-50']">
                <h3 class="truncate text-base font-black text-gray-950">
                  {{ `${jugadora.nombre} ${jugadora.apellido}`.trim() || 'Jugadora sin nombre' }}
                </h3>
                <div class="mt-2 flex flex-wrap gap-2">
                  <span
                    v-for="equipo in jugadora.equipos"
                    :key="equipo"
                    class="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700"
                  >
                    {{ etiquetasEquipo[equipo] }}
                  </span>
                  <span class="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700">
                    {{ estaHabilitada(jugadora) ? 'Habilitada para pagos' : 'Deshabilitada manualmente' }}
                  </span>
                </div>
                <p v-if="erroresPorJugadora[jugadora.id]" class="mt-2 text-sm font-semibold text-red-700" role="alert">
                  {{ erroresPorJugadora[jugadora.id] }}
                </p>
                <p v-if="erroresHabilitacionPorJugadora[jugadora.id]" class="mt-2 text-sm font-semibold text-red-700" role="alert">
                  {{ erroresHabilitacionPorJugadora[jugadora.id] }}
                </p>
              </div>

              <div class="flex shrink-0 flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  :disabled="idsCambiandoHabilitacion.includes(jugadora.id) || idsGuardando.includes(jugadora.id)"
                  :aria-pressed="estaHabilitada(jugadora)"
                  :aria-label="`${estaHabilitada(jugadora) ? 'Deshabilitar' : 'Habilitar'} pagos para ${jugadora.nombre} ${jugadora.apellido}`"
                  :class="[
                    'min-h-11 rounded-xl border px-4 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60',
                    estaHabilitada(jugadora)
                      ? 'border-gray-300 bg-white text-gray-800 hover:bg-gray-100'
                      : 'border-primary-dark bg-primary-dark text-white hover:bg-primary'
                  ]"
                  @click="alternarHabilitacion(jugadora)"
                >
                  {{ idsCambiandoHabilitacion.includes(jugadora.id) ? 'Guardando…' : estaHabilitada(jugadora) ? 'Desactivar' : 'Activar' }}
                </button>

                <label class="flex flex-col gap-1">
                  <span class="sr-only">Estado de mensualidad de {{ jugadora.nombre }} {{ jugadora.apellido }}</span>
                  <select
                    :value="estadoPagoDe(jugadora)"
                    :disabled="!estaHabilitada(jugadora) || idsGuardando.includes(jugadora.id)"
                    :aria-label="`Estado de mensualidad de ${jugadora.nombre} ${jugadora.apellido}`"
                    :class="[
                      'min-h-12 rounded-xl border px-4 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50',
                      clasesEstadoPago[estadoPagoDe(jugadora)]
                    ]"
                    @change="cambiarEstadoPago(jugadora, $event.target.value)"
                  >
                    <option v-for="estado in estadosPago" :key="estado.id" :value="estado.id">
                      {{ estado.label }}
                    </option>
                  </select>
                  <span v-if="idsGuardando.includes(jugadora.id)" class="text-xs font-semibold text-gray-600" role="status">
                    Guardando estado…
                  </span>
                </label>

              </div>
            </div>
          </li>
        </ul>
      </template>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { CurrencyDollarIcon, MagnifyingGlassIcon } from '@heroicons/vue/24/outline';
import {
  actualizarHabilitacionPago,
  guardarPagoMensualidad,
  obtenerJugadorasYPagosMensuales,
  obtenerMesActualMensualidad
} from '../firebase/pagosMensualidad';

const filtrosEquipo = [
  { id: 'todos', label: 'Todos' },
  { id: 'ascenso', label: 'Ascenso' },
  { id: 'serieC', label: 'Serie C' },
  { id: 'escuela', label: 'Escuela' }
];
const etiquetasEquipo = {
  ascenso: 'Ascenso',
  serieC: 'Serie C',
  escuela: 'Escuela'
};
const estadosPago = [
  { id: 'pagado', label: 'Pagado' },
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'aplazado', label: 'Aplazado' },
  { id: 'atrasado', label: 'Atrasado' }
];
const clasesEstadoPago = {
  pagado: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  pendiente: 'border-amber-300 bg-amber-50 text-amber-950',
  aplazado: 'border-blue-300 bg-blue-50 text-blue-950',
  atrasado: 'border-red-300 bg-red-50 text-red-900'
};

const mesActual = ref(obtenerMesActualMensualidad());
const jugadoras = ref([]);
const estadosPagoPorJugadora = ref({});
const habilitacionesPorJugadora = ref({});
const cargando = ref(true);
const errorCarga = ref('');
const equipoSeleccionado = ref('todos');
const busqueda = ref('');
const idsGuardando = ref([]);
const idsCambiandoHabilitacion = ref([]);
const erroresPorJugadora = ref({});
const erroresHabilitacionPorJugadora = ref({});
let intervaloCambioMes = null;

const mesActualTexto = computed(() => {
  const [anio, mes] = mesActual.value.split('-').map(Number);
  return new Intl.DateTimeFormat('es-CL', {
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Santiago'
  }).format(new Date(Date.UTC(anio, mes - 1, 15)));
});

const estaHabilitada = (jugadora) => habilitacionesPorJugadora.value[jugadora.id] !== false;
const estadoPagoDe = (jugadora) => estadosPagoPorJugadora.value[jugadora.id] || 'pendiente';
const jugadorasHabilitadas = computed(() => jugadoras.value.filter(estaHabilitada));
const totalPorEstado = computed(() => {
  const conteos = { pagado: 0, pendiente: 0, aplazado: 0, atrasado: 0 };
  jugadorasHabilitadas.value.forEach((jugadora) => {
    conteos[estadoPagoDe(jugadora)] += 1;
  });
  return conteos;
});

const jugadorasFiltradas = computed(() => {
  const normalizarTexto = (texto) => texto
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const termino = normalizarTexto(busqueda.value.trim());

  return jugadoras.value.filter((jugadora) => {
    const coincideEquipo = equipoSeleccionado.value === 'todos'
      || jugadora.equipos.includes(equipoSeleccionado.value);
    const nombreCompleto = normalizarTexto(`${jugadora.nombre} ${jugadora.apellido}`);

    return coincideEquipo && (!termino || nombreCompleto.includes(termino));
  });
});

const cargarDatos = async () => {
  const mesConsultado = mesActual.value;
  cargando.value = true;
  errorCarga.value = '';

  try {
    const resultado = await obtenerJugadorasYPagosMensuales(mesConsultado);
    if (mesConsultado !== mesActual.value) return;

    jugadoras.value = resultado.jugadoras;
    estadosPagoPorJugadora.value = resultado.estadosPagoPorJugadora || {};
    habilitacionesPorJugadora.value = resultado.habilitacionesPorJugadora || {};
    erroresPorJugadora.value = {};
    erroresHabilitacionPorJugadora.value = {};
  } catch (error) {
    console.error('Error cargando el estado de pagos mensuales:', error);
    if (mesConsultado === mesActual.value) {
      errorCarga.value = 'No se pudieron cargar los pagos. Revisa tu conexión y vuelve a intentarlo.';
    }
  } finally {
    if (mesConsultado === mesActual.value) cargando.value = false;
  }
};

const cambiarEstadoPago = async (jugadora, estado) => {
  if (!estaHabilitada(jugadora) || idsGuardando.value.includes(jugadora.id)) return;
  if (!estadosPago.some((opcion) => opcion.id === estado)) return;

  const mesDelPago = mesActual.value;
  idsGuardando.value = [...idsGuardando.value, jugadora.id];
  const errores = { ...erroresPorJugadora.value };
  delete errores[jugadora.id];
  erroresPorJugadora.value = errores;

  try {
    await guardarPagoMensualidad({
      mes: mesDelPago,
      jugadora,
      estado
    });
    if (mesDelPago === mesActual.value) {
      estadosPagoPorJugadora.value = {
        ...estadosPagoPorJugadora.value,
        [jugadora.id]: estado
      };
    }
  } catch (error) {
    console.error(`Error actualizando el pago mensual de ${jugadora.id}:`, error);
    if (mesDelPago === mesActual.value) {
      erroresPorJugadora.value = {
        ...erroresPorJugadora.value,
        [jugadora.id]: 'No se pudo guardar el cambio. Intenta nuevamente.'
      };
    }
  } finally {
    idsGuardando.value = idsGuardando.value.filter((id) => id !== jugadora.id);
  }
};

const alternarHabilitacion = async (jugadora) => {
  if (idsCambiandoHabilitacion.value.includes(jugadora.id) || idsGuardando.value.includes(jugadora.id)) return;

  const habilitada = !estaHabilitada(jugadora);
  idsCambiandoHabilitacion.value = [...idsCambiandoHabilitacion.value, jugadora.id];
  const errores = { ...erroresHabilitacionPorJugadora.value };
  delete errores[jugadora.id];
  erroresHabilitacionPorJugadora.value = errores;

  try {
    await actualizarHabilitacionPago({ jugadora, habilitada });
    habilitacionesPorJugadora.value = {
      ...habilitacionesPorJugadora.value,
      [jugadora.id]: habilitada
    };
  } catch (error) {
    console.error(`Error cambiando la habilitación de pago de ${jugadora.id}:`, error);
    erroresHabilitacionPorJugadora.value = {
      ...erroresHabilitacionPorJugadora.value,
      [jugadora.id]: 'No se pudo guardar la habilitación. Intenta nuevamente.'
    };
  } finally {
    idsCambiandoHabilitacion.value = idsCambiandoHabilitacion.value
      .filter((id) => id !== jugadora.id);
  }
};

const limpiarFiltros = () => {
  equipoSeleccionado.value = 'todos';
  busqueda.value = '';
};

const revisarCambioMes = () => {
  const nuevoMes = obtenerMesActualMensualidad();
  if (nuevoMes === mesActual.value) return;

  mesActual.value = nuevoMes;
  estadosPagoPorJugadora.value = {};
  erroresPorJugadora.value = {};
  cargarDatos();
};

onMounted(() => {
  cargarDatos();
  intervaloCambioMes = setInterval(revisarCambioMes, 60000);
});

onUnmounted(() => {
  if (intervaloCambioMes) clearInterval(intervaloCambioMes);
});
</script>
