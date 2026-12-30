<template>
  <section
    v-if="cargando || error || encuestas.length"
    class="space-y-4"
    aria-labelledby="encuestas-entrenamiento-titulo"
  >
    <header class="flex items-end justify-between gap-3">
      <div>
        <p class="text-xs font-black uppercase tracking-widest text-primary-light">Voz del equipo</p>
        <h2 id="encuestas-entrenamiento-titulo" class="mt-1 text-xl font-black text-balance text-white sm:text-2xl">Encuestas</h2>
      </div>
    </header>

    <p v-if="cargando && !encuestas.length" class="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70" role="status">
      Cargando encuestas…
    </p>
    <p v-if="error" class="rounded-xl border border-red-300/40 bg-red-950/50 px-4 py-3 text-sm text-red-100" role="alert">
      {{ error }}
      <button type="button" class="ml-2 min-h-11 rounded-lg font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" @click="cargarEncuestas">Reintentar</button>
    </p>

    <article v-for="encuesta in encuestas" :key="encuesta.id" class="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 text-white shadow-md sm:p-5">
      <template v-if="encuesta.hasVoted">
        <p class="rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm font-bold text-primary-light" role="status">¡Gracias por participar!</p>
      </template>
      <template v-else>
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <span class="inline-flex min-h-7 items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 text-[10px] font-black uppercase tracking-wider text-primary-light">{{ etiquetaEquipo(encuesta.equipoDestino) }}</span>
            <h3 class="mt-2 text-base font-black text-pretty sm:text-lg">{{ encuesta.titulo }}</h3>
            <div v-if="encuesta.descripcion" class="mt-2">
              <p
                class="text-sm leading-relaxed text-pretty text-white/75"
                :class="{ 'line-clamp-2': !criteriosExpandidos.has(encuesta.id) }"
              >
                {{ encuesta.descripcion }}
              </p>
              <button
                type="button"
                class="inline-flex min-h-10 items-center text-sm font-bold text-primary-light underline decoration-primary/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
                :aria-expanded="criteriosExpandidos.has(encuesta.id)"
                @click="cambiarVisibilidadCriterios(encuesta.id)"
              >
                {{ criteriosExpandidos.has(encuesta.id) ? 'Ver menos' : 'Ver más' }}
                <span class="sr-only"> los criterios de elección de {{ encuesta.titulo }}</span>
              </button>
            </div>
            <p class="mt-2 text-xs text-white/60">
              {{ encuesta.tipoEncuesta === 'elecciones'
                ? 'Solo un voto por persona'
                : 'Opciones personalizadas' }}
            </p>
          </div>
          <button
            type="button"
            class="min-h-11 shrink-0 rounded-xl bg-primary px-5 py-2 text-sm font-black text-white hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            @click="abrirEncuesta(encuesta)"
          >
            Votar
          </button>
        </div>
      </template>
    </article>
  </section>

  <Teleport to="body">
    <dialog
      ref="modal"
      class="m-auto max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-primary/30 bg-[#0b1718] p-0 text-white backdrop:bg-black/75"
      aria-labelledby="encuesta-voto-titulo"
      @close="limpiarModal"
    >
      <form v-if="encuestaSeleccionada" class="space-y-5 p-5 sm:p-7" @submit.prevent="emitirVoto">
        <header class="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p class="text-xs font-black uppercase tracking-widest text-primary-light">Encuesta del club</p>
            <h2 id="encuesta-voto-titulo" class="mt-1 text-xl font-black text-balance">{{ encuestaSeleccionada.titulo }}</h2>
            <div v-if="encuestaSeleccionada.descripcion" class="mt-3">
              <p
                class="text-sm leading-relaxed text-pretty text-white/75"
                :class="{ 'line-clamp-2': !criteriosExpandidos.has(encuestaSeleccionada.id) }"
              >
                {{ encuestaSeleccionada.descripcion }}
              </p>
              <button
                type="button"
                class="inline-flex min-h-10 items-center text-sm font-bold text-primary-light underline decoration-primary/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
                :aria-expanded="criteriosExpandidos.has(encuestaSeleccionada.id)"
                @click="cambiarVisibilidadCriterios(encuestaSeleccionada.id)"
              >
                {{ criteriosExpandidos.has(encuestaSeleccionada.id) ? 'Ver menos' : 'Ver más' }}
                <span class="sr-only"> los criterios de elección de {{ encuestaSeleccionada.titulo }}</span>
              </button>
            </div>
            <p class="mt-2 text-xs text-white/60">
              {{ encuestaSeleccionada.tipoEncuesta === 'elecciones'
                ? 'Solo un voto por persona'
                : 'Opciones personalizadas' }}
            </p>
          </div>
          <button
            type="button"
            class="min-h-11 shrink-0 rounded-xl border border-white/20 px-3 text-sm font-bold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-light"
            @click="modal?.close()"
          >
            Cerrar
          </button>
        </header>

        <p v-if="errorVoto" class="rounded-xl border border-red-300/40 bg-red-950/50 px-3 py-2 text-sm text-red-100" role="alert">{{ errorVoto }}</p>

        <fieldset class="space-y-2">
          <legend class="mb-2 text-sm font-semibold text-white/75">Elige una opción</legend>
          <ol class="list-decimal space-y-2 pl-6 marker:font-black marker:text-primary-light">
            <li v-for="opcion in encuestaSeleccionada.opciones" :key="opcion.id">
              <label
                class="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3"
                :class="opcionSeleccionada === opcion.id ? 'border-primary bg-primary/15' : 'border-white/15 hover:border-primary/50'"
              >
                <input
                  v-model="opcionSeleccionada"
                  class="size-4 accent-primary"
                  type="radio"
                  name="opcion-encuesta-club"
                  :value="opcion.id"
                  :disabled="enviando"
                />
                <span class="text-sm font-semibold text-pretty">{{ opcion.texto }}</span>
              </label>
            </li>
          </ol>
        </fieldset>

        <button
          type="submit"
          class="min-h-12 w-full rounded-xl bg-primary px-4 py-3 text-sm font-black text-white hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="!opcionSeleccionada || enviando"
        >
          {{ enviando ? 'Registrando voto…' : 'Enviar voto' }}
        </button>
      </form>
    </dialog>
  </Teleport>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { listarEncuestasJugadora, votarEncuestaClub } from '../firebase/encuestasClub';

const INTERVALO_ACTUALIZACION_MS = 15000;
const etiquetasEquipos = {
  ascenso: 'Ascenso',
  serieC: 'Serie C',
  escuela: 'Escuela',
  todos: 'Todo el club'
};
const encuestas = ref([]);
const cargando = ref(true);
const enviando = ref(false);
const error = ref('');
const errorVoto = ref('');
const encuestaSeleccionada = ref(null);
const opcionSeleccionada = ref('');
const criteriosExpandidos = ref(new Set());
const modal = ref(null);
let intervalo = null;
let actualizando = false;

const etiquetaEquipo = (equipo) => etiquetasEquipos[equipo] || equipo;
const cambiarVisibilidadCriterios = (encuestaId) => {
  const expandidos = new Set(criteriosExpandidos.value);
  if (expandidos.has(encuestaId)) expandidos.delete(encuestaId);
  else expandidos.add(encuestaId);
  criteriosExpandidos.value = expandidos;
};

const cargarEncuestas = async () => {
  if (actualizando || document.visibilityState === 'hidden') return;
  actualizando = true;
  try {
    encuestas.value = await listarEncuestasJugadora();
    error.value = '';
  } catch (err) {
    console.error('Error al cargar las encuestas para la jugadora:', err);
    error.value = `No se pudieron cargar las encuestas. ${err?.message || 'Revisa tu conexión e inténtalo nuevamente.'}`;
  } finally {
    cargando.value = false;
    actualizando = false;
  }
};

const abrirEncuesta = async (encuesta) => {
  encuestaSeleccionada.value = encuesta;
  opcionSeleccionada.value = '';
  errorVoto.value = '';
  await cargarEncuestas();
  encuestaSeleccionada.value = encuestas.value.find((item) => item.id === encuesta.id) || encuesta;
  if (encuestaSeleccionada.value.hasVoted) return;
  modal.value?.showModal();
};

const emitirVoto = async () => {
  if (!encuestaSeleccionada.value || !opcionSeleccionada.value || enviando.value) return;
  enviando.value = true;
  errorVoto.value = '';
  try {
    await votarEncuestaClub(encuestaSeleccionada.value.id, opcionSeleccionada.value);
    const encuesta = encuestas.value.find((item) => item.id === encuestaSeleccionada.value.id);
    if (encuesta) encuesta.hasVoted = true;
    modal.value?.close();
  } catch (err) {
    console.error('Error al registrar el voto de la jugadora:', err);
    errorVoto.value = err?.message || 'No se pudo registrar tu voto. Inténtalo nuevamente.';
  } finally {
    enviando.value = false;
  }
};

const limpiarModal = () => {
  encuestaSeleccionada.value = null;
  opcionSeleccionada.value = '';
  errorVoto.value = '';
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
