<template>
  <section class="space-y-6">
    <header class="rounded-xl border-l-4 border-amber-500 bg-slate-950 p-6 text-white">
      <p class="text-sm font-bold uppercase text-amber-300">Agenda del club</p>
      <h2 class="mt-1 text-2xl font-black text-balance">Eventos especiales</h2>
      <p class="mt-2 max-w-2xl text-sm text-slate-200 text-pretty">
        Crea celebraciones y actividades del club sin generar inscripciones de entrenamiento.
      </p>
    </header>

    <form class="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" @submit.prevent="guardar">
      <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 class="text-xl font-black text-gray-900">{{ editandoId ? 'Editar evento' : 'Crear evento' }}</h3>
          <p class="mt-1 text-sm text-gray-600">Los eventos aparecerán en el calendario para los equipos seleccionados.</p>
        </div>
        <button
          v-if="editandoId"
          type="button"
          class="min-h-11 rounded-lg border border-gray-300 px-4 font-bold text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          @click="reiniciarFormulario"
        >
          Cancelar edición
        </button>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="sm:col-span-2">
          <label for="evento-titulo" class="mb-1.5 block text-sm font-bold text-gray-800">Nombre del evento *</label>
          <input
            id="evento-titulo"
            v-model="formulario.titulo"
            required
            maxlength="100"
            type="text"
            placeholder="Ej.: Celebración de aniversario"
            class="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-base focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
        </div>

        <div>
          <label for="evento-tipo" class="mb-1.5 block text-sm font-bold text-gray-800">Tipo *</label>
          <select
            id="evento-tipo"
            v-model="formulario.tipo"
            class="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-base focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-200"
            @change="cambiarTipo"
          >
            <option value="evento">Evento del club</option>
            <option value="aniversario">Aniversario del club</option>
          </select>
        </div>

        <div>
          <label for="evento-fecha" class="mb-1.5 block text-sm font-bold text-gray-800">Fecha *</label>
          <input
            id="evento-fecha"
            v-model="formulario.fecha"
            required
            type="date"
            class="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-base focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
        </div>

        <div>
          <label for="evento-hora" class="mb-1.5 block text-sm font-bold text-gray-800">Hora <span class="font-normal text-gray-500">(opcional)</span></label>
          <input
            id="evento-hora"
            v-model="formulario.hora"
            type="time"
            class="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-base focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
        </div>

        <div>
          <label for="evento-lugar" class="mb-1.5 block text-sm font-bold text-gray-800">Lugar <span class="font-normal text-gray-500">(opcional)</span></label>
          <input
            id="evento-lugar"
            v-model="formulario.lugar"
            type="text"
            maxlength="120"
            placeholder="Ej.: Sede del club"
            class="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-base focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
        </div>

        <div class="sm:col-span-2">
          <label for="evento-descripcion" class="mb-1.5 block text-sm font-bold text-gray-800">Descripción <span class="font-normal text-gray-500">(opcional)</span></label>
          <textarea
            id="evento-descripcion"
            v-model="formulario.descripcion"
            rows="3"
            maxlength="500"
            placeholder="Información útil para las jugadoras..."
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-base focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-200"
          ></textarea>
        </div>
      </div>

      <fieldset class="rounded-lg border border-gray-200 p-4">
        <legend class="px-1 text-sm font-black text-gray-900">Visible para *</legend>
        <p class="mb-3 text-sm text-gray-600">Elige uno, varios equipos o todos.</p>
        <button
          type="button"
          class="mb-3 min-h-11 rounded-lg border border-amber-600 px-3 font-bold text-amber-950 hover:bg-amber-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
          @click="seleccionarTodosLosEquipos"
        >
          Seleccionar todos
        </button>
        <div class="flex flex-wrap gap-3">
          <label
            v-for="equipo in equiposDisponibles"
            :key="equipo.id"
            class="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 font-semibold text-gray-800 hover:bg-amber-50 has-[:checked]:border-amber-600 has-[:checked]:bg-amber-50"
          >
            <input
              v-model="formulario.equipos"
              type="checkbox"
              :value="equipo.id"
              class="size-4 accent-amber-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            />
            {{ equipo.nombre }}
          </label>
        </div>
        <p v-if="errorEquipos" class="mt-2 text-sm font-semibold text-red-700" role="alert">{{ errorEquipos }}</p>
      </fieldset>

      <label
        v-if="formulario.tipo === 'aniversario'"
        class="flex cursor-pointer items-start gap-3 rounded-lg border-2 border-amber-300 bg-amber-50 p-4"
      >
        <input
          v-model="formulario.repeticionAnual"
          type="checkbox"
          class="mt-1 size-4 accent-amber-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
        />
        <span>
          <span class="block font-black text-amber-950">Repetir cada año</span>
          <span class="mt-1 block text-sm text-amber-900">Se marcará en el calendario como el cumpleaños del club y tendrá prioridad visual.</span>
        </span>
      </label>

      <p v-if="errorGuardar" class="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">
        {{ errorGuardar }}
      </p>
      <p v-if="mensajeExito" class="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800" role="status">
        {{ mensajeExito }}
      </p>

      <button
        type="submit"
        :disabled="guardando"
        class="min-h-11 w-full rounded-lg bg-slate-950 px-5 py-3 font-black text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        {{ guardando ? 'Guardando...' : editandoId ? 'Guardar cambios' : 'Crear evento' }}
      </button>
    </form>

    <section class="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 class="text-xl font-black text-gray-900">Eventos creados</h3>
          <p class="mt-1 text-sm text-gray-600">Los aniversarios recurrentes se muestran con su próxima fecha.</p>
        </div>
        <span class="rounded-full bg-gray-100 px-3 py-1 text-sm font-bold text-gray-700">{{ eventosOrdenados.length }} eventos</span>
      </div>

      <p v-if="errorCarga" class="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">
        {{ errorCarga }}
      </p>
      <p v-else-if="cargandoLista" class="py-8 text-center text-sm font-semibold text-gray-600" role="status">Cargando eventos...</p>
      <div v-else-if="eventosOrdenados.length === 0" class="mt-4 rounded-lg bg-gray-50 px-4 py-8 text-center">
        <p class="font-bold text-gray-800">Todavía no hay eventos creados</p>
        <p class="mt-1 text-sm text-gray-600">Crea el primero usando el formulario.</p>
      </div>
      <ul v-else class="mt-4 divide-y divide-gray-200">
        <li v-for="evento in eventosOrdenados" :key="evento.id" class="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span v-if="evento.tipo === 'aniversario'" class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-950">
                <CakeIcon class="size-4" aria-hidden="true" />
                Aniversario
              </span>
              <h4 class="font-black text-gray-900">{{ evento.titulo }}</h4>
            </div>
            <p class="mt-1 text-sm text-gray-600">{{ formatearFecha(obtenerProximaFecha(evento)) }}<span v-if="evento.hora"> · {{ evento.hora }}</span></p>
            <p class="mt-1 text-sm font-semibold text-gray-700">{{ nombreEquipos(evento.equipos) }}</p>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="min-h-11 rounded-lg border border-gray-300 px-4 font-bold text-gray-800 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              @click="editar(evento)"
            >
              Editar
            </button>
            <button
              type="button"
              class="min-h-11 rounded-lg border border-red-300 px-4 font-bold text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
              @click="confirmarEliminacion(evento)"
            >
              Eliminar
            </button>
          </div>
        </li>
      </ul>
    </section>

    <ModalConfirmacion
      v-model="mostrarModal"
      :titulo="modalConfig.titulo"
      :mensaje="modalConfig.mensaje"
      :detalles="modalConfig.detalles"
      :tipo="modalConfig.tipo"
      :texto-confirmar="modalConfig.textoConfirmar"
      :cargando="eliminando"
      @confirmar="eliminar"
    />
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { CakeIcon } from '@heroicons/vue/24/outline';
import ModalConfirmacion from './ModalConfirmacion.vue';
import {
  eliminarEventoClub,
  guardarEventoClub,
  obtenerEventosClub,
  obtenerProximaFechaEventoClub
} from '../firebase/eventosClub';

const equiposDisponibles = [
  { id: 'ascenso', nombre: 'Ascenso' },
  { id: 'escuela', nombre: 'Escuela' },
  { id: 'serieC', nombre: 'Serie C' }
];

const formularioVacio = () => ({
  titulo: '',
  descripcion: '',
  fecha: '',
  hora: '',
  tipo: 'evento',
  equipos: equiposDisponibles.map(({ id }) => id),
  lugar: '',
  repeticionAnual: false
});

const formulario = ref(formularioVacio());
const eventos = ref([]);
const guardando = ref(false);
const cargandoLista = ref(false);
const eliminando = ref(false);
const editandoId = ref(null);
const errorGuardar = ref('');
const errorCarga = ref('');
const errorEquipos = ref('');
const mensajeExito = ref('');
const mostrarModal = ref(false);
const eventoAEliminar = ref(null);
const modalConfig = reactive({
  titulo: '¿Eliminar evento?',
  mensaje: '',
  detalles: 'Esta acción no se puede deshacer.',
  tipo: 'danger',
  textoConfirmar: 'Eliminar'
});

const eventosOrdenados = computed(() => {
  return [...eventos.value].sort((a, b) => obtenerProximaFecha(a) - obtenerProximaFecha(b));
});

const nombreEquipos = (equipos) => {
  if (!Array.isArray(equipos) || equipos.length === equiposDisponibles.length) return 'Todos los equipos';
  return equiposDisponibles
    .filter(({ id }) => equipos.includes(id))
    .map(({ nombre }) => nombre)
    .join(' · ');
};

const obtenerProximaFecha = (evento) => obtenerProximaFechaEventoClub(evento);

const formatearFecha = (fecha) => fecha.toLocaleDateString('es-CL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});

const cargarEventos = async () => {
  cargandoLista.value = true;
  errorCarga.value = '';
  try {
    eventos.value = await obtenerEventosClub();
  } catch (error) {
    errorCarga.value = `No se pudieron cargar los eventos: ${error.message}`;
  } finally {
    cargandoLista.value = false;
  }
};

const reiniciarFormulario = () => {
  formulario.value = formularioVacio();
  editandoId.value = null;
  errorGuardar.value = '';
  errorEquipos.value = '';
  mensajeExito.value = '';
};

const cambiarTipo = () => {
  formulario.value.repeticionAnual = formulario.value.tipo === 'aniversario';
};

const seleccionarTodosLosEquipos = () => {
  formulario.value.equipos = equiposDisponibles.map(({ id }) => id);
  errorEquipos.value = '';
};

const editar = (evento) => {
  formulario.value = {
    ...formularioVacio(),
    ...evento,
    equipos: Array.isArray(evento.equipos) ? [...evento.equipos] : equiposDisponibles.map(({ id }) => id),
    fecha: typeof evento.fecha === 'string' ? evento.fecha.slice(0, 10) : new Date(evento.fecha.seconds * 1000).toISOString().slice(0, 10),
    repeticionAnual: evento.repeticionAnual === true
  };
  editandoId.value = evento.id;
  errorGuardar.value = '';
  mensajeExito.value = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const guardar = async () => {
  errorGuardar.value = '';
  errorEquipos.value = '';
  mensajeExito.value = '';

  if (!formulario.value.equipos.length) {
    errorEquipos.value = 'Selecciona al menos un equipo para mostrar el evento.';
    return;
  }

  guardando.value = true;
  try {
    const mensajeGuardado = editandoId.value ? 'Evento actualizado.' : 'Evento creado.';
    await guardarEventoClub(formulario.value, editandoId.value);
    reiniciarFormulario();
    mensajeExito.value = mensajeGuardado;
    await cargarEventos();
  } catch (error) {
    errorGuardar.value = `No se pudo guardar el evento: ${error.message}`;
  } finally {
    guardando.value = false;
  }
};

const confirmarEliminacion = (evento) => {
  eventoAEliminar.value = evento;
  modalConfig.mensaje = `Se eliminará "${evento.titulo}" del calendario.`;
  mostrarModal.value = true;
};

const eliminar = async () => {
  if (!eventoAEliminar.value) return;
  eliminando.value = true;
  try {
    await eliminarEventoClub(eventoAEliminar.value.id);
    eventos.value = eventos.value.filter(({ id }) => id !== eventoAEliminar.value.id);
    mostrarModal.value = false;
    eventoAEliminar.value = null;
    mensajeExito.value = 'Evento eliminado.';
  } catch (error) {
    errorGuardar.value = `No se pudo eliminar el evento: ${error.message}`;
  } finally {
    eliminando.value = false;
  }
};

onMounted(cargarEventos);
</script>
