<template>
  <section class="space-y-6" aria-labelledby="encuestas-admin-titulo">
    <header class="rounded-t-2xl border-b border-primary/30 bg-[#0b1718] px-5 py-6 text-white sm:px-7">
      <p class="text-xs font-black uppercase tracking-widest text-primary-light">Panel de administración</p>
      <div class="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 id="encuestas-admin-titulo" class="text-2xl font-black text-balance sm:text-3xl">Encuestas del club</h1>
          <p class="mt-1 max-w-2xl text-sm text-pretty text-white/65">Crea votaciones para un equipo o para todo el club. Los votos y sus autoras solo son visibles para administración.</p>
        </div>
        <p class="inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-primary/30 px-3 text-xs font-bold uppercase text-primary-light sm:self-auto" aria-live="polite">
          <span class="size-2 rounded-full bg-emerald-300" aria-hidden="true"></span>
          Actualización en vivo
        </p>
      </div>
    </header>

    <p v-if="errorActualizacion" class="rounded-xl border border-red-300/40 bg-red-950/40 px-4 py-3 text-sm text-red-100" role="alert">
      {{ errorActualizacion }}
    </p>

    <div class="grid gap-6 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.2fr)]">
      <form class="h-fit space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" @submit.prevent="crearEncuesta">
        <div>
          <p class="text-xs font-black uppercase tracking-widest text-primary-dark">Nueva votación</p>
          <h2 class="mt-1 text-xl font-black text-gray-950 text-balance">Diseña tu encuesta</h2>
        </div>

        <p v-if="errorFormulario" class="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {{ errorFormulario }}
        </p>

        <label class="block space-y-1.5">
          <span class="text-sm font-bold text-gray-800">Título de la encuesta</span>
          <input
            v-model.trim="titulo"
            class="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-950 outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
            type="text"
            maxlength="120"
            placeholder="Ej.: ¿Qué horario prefieren para entrenar?"
            required
          />
        </label>

        <details class="rounded-xl border border-gray-200 bg-gray-50 px-3">
          <summary class="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm font-bold text-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <span>Descripción de criterios</span>
            <span class="shrink-0 text-xs font-semibold text-gray-500">Opcional</span>
          </summary>
          <label class="block space-y-1.5 border-t border-gray-200 py-3">
            <span class="sr-only">Descripción de los criterios de elección</span>
            <textarea
              v-model.trim="descripcion"
              class="min-h-24 w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-950 outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              maxlength="500"
              rows="3"
              placeholder="Explica qué deben considerar las jugadoras al elegir."
            />
            <span class="block text-right text-xs tabular-nums text-gray-500">{{ descripcion.length }}/500</span>
          </label>
        </details>

        <label class="block space-y-1.5">
          <span class="text-sm font-bold text-gray-800">Tipo de encuesta</span>
          <select
            v-model="tipoEncuesta"
            class="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-950 outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <option value="elecciones">Elección de representantes</option>
            <option value="personalizada">Opciones personalizadas</option>
          </select>
        </label>

        <label v-if="tipoEncuesta === 'elecciones'" class="block space-y-1.5">
          <span class="text-sm font-bold text-gray-800">Categoría de las candidatas</span>
          <select
            v-model="equipoCandidatas"
            class="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-950 outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <option value="todas">Todas las jugadoras registradas</option>
            <option value="ascenso">Ascenso</option>
            <option value="serieC">Serie C</option>
            <option value="escuela">Escuela</option>
          </select>
          <span class="block text-xs leading-relaxed text-gray-500">Las candidatas se cargarán desde los perfiles registrados. Esta categoría es independiente del equipo destino de la encuesta.</span>
        </label>

        <fieldset v-else class="space-y-2.5">
          <legend class="mb-2 text-sm font-bold text-gray-800">Opciones de la encuesta</legend>
          <label v-for="(opcion, indice) in opciones" :key="indice" class="flex items-center gap-2">
            <span class="w-20 shrink-0 text-xs font-bold uppercase text-gray-500">Opción {{ indice + 1 }}</span>
            <input
              v-model.trim="opciones[indice]"
              class="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-950 outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              type="text"
              maxlength="80"
              :aria-label="`Texto de la opción ${indice + 1}`"
              :placeholder="`Escribe la opción ${indice + 1}`"
              required
            />
            <button
              v-if="opciones.length > 2"
              type="button"
              class="min-h-11 shrink-0 rounded-lg border border-gray-300 px-3 text-xs font-bold text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              :aria-label="`Eliminar opción ${indice + 1}`"
              @click="quitarOpcion(indice)"
            >
              Quitar
            </button>
          </label>
          <button
            v-if="opciones.length < 10"
            type="button"
            class="min-h-11 rounded-lg border border-dashed border-gray-400 px-3 text-sm font-bold text-gray-700 hover:border-primary hover:text-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            @click="opciones.push('')"
          >
            + Agregar otra opción
          </button>
        </fieldset>

        <label class="block space-y-1.5">
          <span class="text-sm font-bold text-gray-800">Equipo destino de la encuesta</span>
          <select
            v-model="equipoDestino"
            class="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-950 outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <option value="ascenso">Ascenso</option>
            <option value="serieC">Serie C</option>
            <option value="escuela">Escuela</option>
            <option value="todos">Todo el club</option>
          </select>
        </label>

        <button
          type="submit"
          class="min-h-12 w-full rounded-xl bg-primary px-4 py-3 text-sm font-black text-white hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="creando"
        >
          {{ creando ? 'Creando encuesta…' : 'Crear encuesta' }}
        </button>
      </form>

      <section class="min-w-0 space-y-4" aria-labelledby="encuestas-listado-titulo">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p class="text-xs font-black uppercase tracking-widest text-primary-dark">Seguimiento</p>
            <h2 id="encuestas-listado-titulo" class="mt-1 text-xl font-black text-gray-950 text-balance">Votaciones creadas</h2>
          </div>
          <span class="text-sm font-semibold tabular-nums text-gray-600">{{ encuestas.length }} encuestas</span>
        </div>

        <p v-if="cargando && !encuestas.length" class="rounded-xl border border-gray-200 bg-white px-4 py-6 text-sm text-gray-600" role="status">
          Cargando encuestas…
        </p>
        <p v-else-if="!encuestas.length" class="rounded-xl border border-gray-200 bg-white px-4 py-6 text-sm text-gray-600">
          Todavía no hay encuestas. Crea la primera desde el formulario.
        </p>

        <div v-else class="grid gap-3 sm:grid-cols-2">
          <button
            v-for="encuesta in encuestas"
            :key="encuesta.id"
            type="button"
            class="min-h-28 rounded-xl border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            :class="encuestaSeleccionadaId === encuesta.id ? 'border-primary bg-emerald-50' : 'border-gray-200 bg-white hover:border-primary/40'"
            :aria-pressed="encuestaSeleccionadaId === encuesta.id"
            @click="seleccionarEncuesta(encuesta.id)"
          >
            <span class="flex items-start justify-between gap-3">
              <span class="font-bold text-gray-950 text-pretty">{{ encuesta.titulo }}</span>
              <span
                class="shrink-0 rounded-full border px-2 py-1 text-[10px] font-black uppercase"
                :class="encuesta.estado === 'abierta' ? 'border-emerald-700/30 text-emerald-800' : 'border-gray-300 text-gray-600'"
              >
                {{ encuesta.estado === 'abierta' ? 'Abierta' : 'Cerrada' }}
              </span>
            </span>
            <span class="mt-3 flex justify-between gap-2 text-xs text-gray-600">
              <span>{{ etiquetaEquipo(encuesta.equipoDestino) }}</span>
              <span class="font-bold tabular-nums">{{ encuesta.totalVotos }} votos</span>
            </span>
          </button>
        </div>

        <article v-if="encuestaSeleccionada" class="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" aria-live="polite">
          <header class="flex flex-col gap-3 border-b border-gray-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p class="text-xs font-black uppercase tracking-widest text-primary-dark">{{ etiquetaEquipo(encuestaSeleccionada.equipoDestino) }}</p>
              <h3 class="mt-1 text-lg font-black text-gray-950 text-balance">{{ encuestaSeleccionada.titulo }}</h3>
              <details v-if="encuestaSeleccionada.descripcion" class="mt-2 rounded-xl border border-gray-200 bg-gray-50 px-3">
                <summary class="flex min-h-11 cursor-pointer items-center text-sm font-bold text-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                  Criterios de elección
                </summary>
                <p class="border-t border-gray-200 py-3 text-sm leading-relaxed text-pretty text-gray-600">{{ encuestaSeleccionada.descripcion }}</p>
              </details>
              <p class="mt-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                {{ encuestaSeleccionada.tipoEncuesta === 'elecciones'
                  ? `Elección · Candidatas: ${etiquetaCandidatas(encuestaSeleccionada.equipoCandidatas)}`
                  : 'Opciones personalizadas' }}
              </p>
            </div>
            <span class="shrink-0 text-sm font-bold tabular-nums text-gray-700">{{ encuestaSeleccionada.totalVotos }} votos</span>
          </header>

          <div>
            <h4 class="mb-3 text-sm font-black text-gray-900">Recuento de votos</h4>
            <ol class="list-decimal space-y-3 pl-6 marker:font-black marker:text-primary-dark">
              <li v-for="opcion in encuestaSeleccionada.resultados" :key="opcion.id">
                <div class="mb-1 flex justify-between gap-3 text-sm">
                  <span class="font-semibold text-gray-800 text-pretty">{{ opcion.texto }}</span>
                  <span class="shrink-0 font-bold tabular-nums text-gray-700">{{ opcion.votos }}</span>
                </div>
                <div class="h-2 overflow-hidden rounded-full bg-gray-100" role="progressbar" :aria-label="`Votos para ${opcion.texto}`" :aria-valuenow="opcion.votos" aria-valuemin="0" :aria-valuemax="Math.max(encuestaSeleccionada.totalVotos, 1)">
                  <div class="h-full rounded-full bg-primary" :style="{ width: `${porcentaje(opcion.votos, encuestaSeleccionada.totalVotos)}%` }"></div>
                </div>
              </li>
            </ol>
          </div>

          <div>
            <h4 class="mb-3 text-sm font-black text-gray-900">Quién votó por cada opción</h4>
            <p v-if="!votantesEncuesta.length && cargandoVotantes" class="border border-gray-200 px-3 py-4 text-sm text-gray-600" role="status">
              Cargando votos…
            </p>
            <p v-else-if="!votantesEncuesta.length" class="border border-gray-200 px-3 py-4 text-sm text-gray-600">
              Aún no se registraron votos.
            </p>
            <ul v-else class="divide-y divide-gray-200 border-y border-gray-200">
              <li v-for="votante in votantesEncuesta" :key="votante.id" class="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span class="font-semibold text-gray-900 text-pretty">{{ votante.nombre }}</span>
                <span class="text-sm text-gray-600">{{ votante.equipos }} <span aria-hidden="true">·</span> {{ votante.opcion }}</span>
              </li>
            </ul>
          </div>

          <p v-if="errorGestion" class="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{{ errorGestion }}</p>
          <div v-if="encuestaSeleccionada.estado === 'abierta'" class="border-t border-gray-200 pt-4">
            <p v-if="confirmandoCierre" class="mb-3 text-sm text-gray-700">¿Cerrar esta encuesta? Las jugadoras ya no podrán votar.</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-if="!confirmandoCierre"
                type="button"
                class="min-h-11 border border-red-300 px-4 py-2 text-sm font-bold text-red-800 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                @click="confirmandoCierre = true"
              >
                Cerrar encuesta
              </button>
              <template v-else>
                <button type="button" class="min-h-11 border border-gray-300 px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50" @click="confirmandoCierre = false">Seguir votando</button>
                <button
                  type="button"
                  class="min-h-11 bg-red-800 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"
                  :disabled="cerrando"
                  @click="cerrarEncuesta"
                >
                  {{ cerrando ? 'Cerrando…' : 'Confirmar cierre' }}
                </button>
              </template>
            </div>
          </div>
          <div v-else class="border-t border-gray-200 pt-4">
            <p v-if="confirmandoEliminacion" class="mb-3 text-sm text-red-800" role="alert">
              Esta acción eliminará la encuesta y todos sus votos de forma permanente.
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-if="!confirmandoEliminacion"
                type="button"
                class="min-h-11 border border-red-300 px-4 py-2 text-sm font-bold text-red-800 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                @click="confirmandoEliminacion = true; errorGestion = ''"
              >
                Eliminar encuesta
              </button>
              <template v-else>
                <button
                  type="button"
                  class="min-h-11 border border-gray-300 px-4 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50"
                  :disabled="eliminando"
                  @click="confirmandoEliminacion = false"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  class="min-h-11 bg-red-800 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"
                  :disabled="eliminando"
                  @click="eliminarEncuesta"
                >
                  {{ eliminando ? 'Eliminando…' : 'Confirmar eliminación' }}
                </button>
              </template>
            </div>
          </div>
        </article>
      </section>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  cerrarEncuestaClub,
  crearEncuestaClub,
  eliminarEncuestaClub,
  listarEncuestasAdmin,
  obtenerVotosEncuestaAdmin
} from '../firebase/encuestasClub';

const INTERVALO_ACTUALIZACION_MS = 3000;
const etiquetasEquipos = {
  ascenso: 'Ascenso',
  serieC: 'Serie C',
  escuela: 'Escuela',
  todos: 'Todo el club'
};
const etiquetasCandidatas = {
  todas: 'todas las jugadoras',
  ascenso: 'Ascenso',
  serieC: 'Serie C',
  escuela: 'Escuela'
};

const titulo = ref('');
const descripcion = ref('');
const tipoEncuesta = ref('elecciones');
const equipoCandidatas = ref('todas');
const opciones = ref(['', '']);
const equipoDestino = ref('ascenso');
const encuestas = ref([]);
const encuestaSeleccionadaId = ref('');
const votantesEncuesta = ref([]);
const cursorVotantes = ref(null);
const cargando = ref(true);
const cargandoVotantes = ref(false);
const creando = ref(false);
const cerrando = ref(false);
const eliminando = ref(false);
const confirmandoCierre = ref(false);
const confirmandoEliminacion = ref(false);
const errorFormulario = ref('');
const errorActualizacion = ref('');
const errorGestion = ref('');
let intervalo = null;
let actualizando = false;
let encuestaDetalleId = '';
let actualizandoVotantes = false;
const idsVotantes = new Set();

const encuestaSeleccionada = computed(() =>
  encuestas.value.find((encuesta) => encuesta.id === encuestaSeleccionadaId.value) || null
);

watch(encuestaSeleccionadaId, () => {
  confirmandoCierre.value = false;
  confirmandoEliminacion.value = false;
});

const etiquetaEquipo = (equipo) => etiquetasEquipos[equipo] || equipo;
const etiquetaCandidatas = (equipo) => etiquetasCandidatas[equipo] || equipo;

const porcentaje = (votos, total) => total > 0 ? Math.round((votos / total) * 100) : 0;

const cargarVotantes = async (encuestaId, reiniciar = false) => {
  if (!encuestaId || actualizandoVotantes) return;
  if (reiniciar || encuestaDetalleId !== encuestaId) {
    encuestaDetalleId = encuestaId;
    votantesEncuesta.value = [];
    cursorVotantes.value = null;
    idsVotantes.clear();
  }
  if (encuestaDetalleId !== encuestaId) return;

  actualizandoVotantes = true;
  cargandoVotantes.value = true;
  try {
    const respuesta = await obtenerVotosEncuestaAdmin(encuestaId, cursorVotantes.value);
    if (encuestaDetalleId !== encuestaId) return;
    respuesta.votantes.forEach((votante) => {
      if (idsVotantes.has(votante.id)) return;
      idsVotantes.add(votante.id);
      votantesEncuesta.value.push(votante);
    });
    cursorVotantes.value = respuesta.siguienteCursor;
    errorGestion.value = '';
  } catch (error) {
    console.error('Error al actualizar los votos de la encuesta:', error);
    errorGestion.value = error?.message || 'No se pudieron actualizar los votos.';
  } finally {
    actualizandoVotantes = false;
    cargandoVotantes.value = false;
    if (encuestaSeleccionadaId.value && encuestaDetalleId !== encuestaSeleccionadaId.value) {
      cargarVotantes(encuestaSeleccionadaId.value, true);
    }
  }
};

const seleccionarEncuesta = (encuestaId) => {
  if (encuestaId === encuestaSeleccionadaId.value) return;
  encuestaSeleccionadaId.value = encuestaId;
  cargarVotantes(encuestaId, true);
};

const cargarEncuestas = async () => {
  if (actualizando || document.visibilityState === 'hidden') return;
  actualizando = true;
  try {
    encuestas.value = await listarEncuestasAdmin();
    if (!encuestas.value.some((encuesta) => encuesta.id === encuestaSeleccionadaId.value)) {
      encuestaSeleccionadaId.value = encuestas.value[0]?.id || '';
    }
    const seleccionada = encuestaSeleccionada.value;
    if (seleccionada && (
      votantesEncuesta.value.length < seleccionada.totalVotos
      || encuestaDetalleId !== seleccionada.id
    )) {
      await cargarVotantes(seleccionada.id, encuestaDetalleId !== seleccionada.id);
    }
    errorActualizacion.value = '';
  } catch (error) {
    console.error('Error al actualizar las encuestas del club:', error);
    errorActualizacion.value = `No se pudieron actualizar las encuestas. ${error?.message || 'Revisa tu conexión e inténtalo nuevamente.'}`;
  } finally {
    cargando.value = false;
    actualizando = false;
  }
};

const crearEncuesta = async () => {
  errorFormulario.value = '';
  const opcionesLimpias = opciones.value.map((opcion) => opcion.trim());
  if (tipoEncuesta.value === 'personalizada' && opcionesLimpias.some((opcion) => !opcion)) {
    errorFormulario.value = 'Completa todas las opciones antes de crear la encuesta.';
    return;
  }

  creando.value = true;
  try {
    const encuesta = await crearEncuestaClub(
      titulo.value,
      descripcion.value,
      tipoEncuesta.value,
      tipoEncuesta.value === 'personalizada' ? opcionesLimpias : [],
      equipoDestino.value,
      equipoCandidatas.value
    );
    titulo.value = '';
    descripcion.value = '';
    opciones.value = ['', ''];
    encuestaSeleccionadaId.value = encuesta.id;
    await cargarEncuestas();
  } catch (error) {
    console.error('Error al crear la encuesta del club:', error);
    errorFormulario.value = error?.message || 'No se pudo crear la encuesta. Inténtalo nuevamente.';
  } finally {
    creando.value = false;
  }
};

const quitarOpcion = (indice) => {
  if (opciones.value.length > 2) opciones.value.splice(indice, 1);
};

const cerrarEncuesta = async () => {
  if (!encuestaSeleccionada.value) return;
  cerrando.value = true;
  errorGestion.value = '';
  try {
    await cerrarEncuestaClub(encuestaSeleccionada.value.id);
    confirmandoCierre.value = false;
    await cargarEncuestas();
  } catch (error) {
    console.error('Error al cerrar la encuesta del club:', error);
    errorGestion.value = error?.message || 'No se pudo cerrar la encuesta. Inténtalo nuevamente.';
  } finally {
    cerrando.value = false;
  }
};

const eliminarEncuesta = async () => {
  if (!encuestaSeleccionada.value || encuestaSeleccionada.value.estado !== 'cerrada') return;
  eliminando.value = true;
  errorGestion.value = '';
  try {
    await eliminarEncuestaClub(encuestaSeleccionada.value.id);
    confirmandoEliminacion.value = false;
    encuestaSeleccionadaId.value = '';
    await cargarEncuestas();
  } catch (error) {
    console.error('Error al eliminar la encuesta del club:', error);
    errorGestion.value = error?.message || 'No se pudo eliminar la encuesta. Inténtalo nuevamente.';
  } finally {
    eliminando.value = false;
  }
};

const actualizarAlVolver = () => {
  if (document.visibilityState === 'visible') cargarEncuestas();
};

onMounted(() => {
  cargarEncuestas();
  intervalo = window.setInterval(cargarEncuestas, INTERVALO_ACTUALIZACION_MS);
  document.addEventListener('visibilitychange', actualizarAlVolver);
});

onUnmounted(() => {
  if (intervalo) window.clearInterval(intervalo);
  document.removeEventListener('visibilitychange', actualizarAlVolver);
});
</script>
