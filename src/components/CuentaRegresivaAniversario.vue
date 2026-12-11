<template>
  <section
    v-if="aniversarioActivo"
    class="bg-[#071112] px-4 py-6 text-white sm:px-6 lg:px-8"
    aria-labelledby="cuenta-aniversario-titulo"
  >
    <div class="mx-auto max-w-6xl">
      <div class="relative isolate overflow-hidden bg-slate-950 px-5 py-7 shadow-xl sm:px-8 sm:py-9">
        <div class="absolute inset-y-0 left-0 w-1.5 bg-amber-400" aria-hidden="true"></div>
        <div class="grid gap-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div class="flex items-center gap-4 sm:gap-6">
            <img
              :src="logoVikingas"
              alt="Escudo de CD Vikingas"
              class="size-16 shrink-0 object-contain sm:size-20"
            />
            <div>
              <p class="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-amber-300 sm:text-sm">
                <CakeIcon class="size-5" aria-hidden="true" />
                {{ esHoy ? 'Hoy celebramos' : 'Se acerca nuestro aniversario' }}
              </p>
              <h2 id="cuenta-aniversario-titulo" class="mt-1 text-balance text-2xl font-black uppercase sm:text-3xl" style="font-family: 'Gobold High', sans-serif;">
                {{ eventoAniversario.titulo }}
              </h2>
              <p class="mt-1 text-sm capitalize text-white/75">{{ fechaFormateada }}</p>
            </div>
          </div>

          <div class="grid grid-cols-4 gap-2 sm:gap-3" role="timer" :aria-label="etiquetaCuentaRegresiva">
            <div
              v-for="unidad in unidades"
              :key="unidad.etiqueta"
              class="min-w-0 bg-amber-300 px-2 py-3 text-center text-slate-950 sm:min-w-16 sm:px-3"
            >
              <span class="block text-2xl font-black tabular-nums sm:text-3xl">{{ unidad.valor }}</span>
              <span class="mt-1 block text-[0.6rem] font-black uppercase tracking-wide sm:text-xs">{{ unidad.etiqueta }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <p v-else-if="errorCarga" class="border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800" role="alert">
    No pudimos cargar la cuenta regresiva del aniversario.
  </p>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { CakeIcon } from '@heroicons/vue/24/outline';
import logoVikingas from '../utils/logoVikingas.js';
import { obtenerEventosClub, obtenerProximaFechaEventoClub } from '../firebase/eventosClub';

const eventoAniversario = ref(null);
const ahora = ref(new Date());
const errorCarga = ref(false);
let intervalo = null;

const fechaObjetivo = computed(() => eventoAniversario.value?.fechaObjetivo || null);
const diasCalendarioRestantes = computed(() => {
  if (!fechaObjetivo.value) return null;
  const destino = Date.UTC(fechaObjetivo.value.getFullYear(), fechaObjetivo.value.getMonth(), fechaObjetivo.value.getDate());
  const hoy = Date.UTC(ahora.value.getFullYear(), ahora.value.getMonth(), ahora.value.getDate());
  return Math.round((destino - hoy) / 86400000);
});

const esHoy = computed(() => diasCalendarioRestantes.value === 0);

const tiempoRestante = computed(() => Math.max(0, fechaObjetivo.value?.getTime() - ahora.value.getTime() || 0));
const aniversarioActivo = computed(() => diasCalendarioRestantes.value !== null
  && diasCalendarioRestantes.value >= 0
  && diasCalendarioRestantes.value <= 7
  && tiempoRestante.value <= 7 * 24 * 60 * 60 * 1000);
const unidades = computed(() => {
  const segundosTotales = Math.floor(tiempoRestante.value / 1000);
  const dias = Math.floor(segundosTotales / 86400);
  const horas = Math.floor((segundosTotales % 86400) / 3600);
  const minutos = Math.floor((segundosTotales % 3600) / 60);
  const segundos = segundosTotales % 60;

  return [
    { valor: String(dias).padStart(2, '0'), etiqueta: 'Días' },
    { valor: String(horas).padStart(2, '0'), etiqueta: 'Horas' },
    { valor: String(minutos).padStart(2, '0'), etiqueta: 'Min' },
    { valor: String(segundos).padStart(2, '0'), etiqueta: 'Seg' }
  ];
});

const etiquetaCuentaRegresiva = computed(() => {
  if (esHoy.value) return 'El aniversario del club es hoy';
  return `Faltan ${unidades.value.map(({ valor, etiqueta }) => `${valor} ${etiqueta.toLowerCase()}`).join(', ')} para el aniversario`;
});

const fechaFormateada = computed(() => fechaObjetivo.value?.toLocaleDateString('es-CL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric'
}) || '');

const buscarAniversario = async () => {
  try {
    const ahoraActual = new Date();
    const eventos = await obtenerEventosClub();
    const aniversarioProximo = eventos
      .filter((evento) => evento.tipo === 'aniversario')
      .map((evento) => {
        const fechaObjetivo = obtenerProximaFechaEventoClub(evento, ahoraActual);
        fechaObjetivo.setHours(0, 0, 0, 0);

        if (evento.hora) {
          const [horas, minutos] = evento.hora.split(':').map(Number);
          fechaObjetivo.setHours(horas || 0, minutos || 0, 0, 0);
        }

        return { ...evento, fechaObjetivo };
      })
      .filter((evento) => {
        const inicioDelDia = new Date(ahoraActual);
        inicioDelDia.setHours(0, 0, 0, 0);
        return evento.fechaObjetivo >= inicioDelDia;
      })
      .sort((a, b) => a.fechaObjetivo - b.fechaObjetivo)[0];

    eventoAniversario.value = aniversarioProximo || null;
  } catch (error) {
    console.error('Error al cargar el aniversario del club:', error);
    errorCarga.value = true;
  }
};

onMounted(() => {
  buscarAniversario();
  intervalo = window.setInterval(() => {
    ahora.value = new Date();
  }, 1000);
});

onUnmounted(() => {
  if (intervalo) window.clearInterval(intervalo);
});
</script>
