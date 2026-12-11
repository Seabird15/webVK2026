<template>
  <main class="min-h-dvh overflow-hidden bg-[#080b0c] text-white">
    <section class="relative isolate flex min-h-[min(760px,88svh)] items-end">
      <img
        src="/fotos-vikingas/foto-club.webp"
        alt=""
        aria-hidden="true"
        fetchpriority="high"
        class="absolute inset-0 size-full object-cover object-[50%_42%]"
      />
      <div class="absolute inset-0 bg-black/55" aria-hidden="true"></div>

      <div class="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-32 sm:px-8 sm:pb-24 lg:px-12">
        <p class="mb-5 text-xs font-black uppercase tracking-[0.24em] text-primary sm:text-sm">
          Club Deportivo Vikingas · Desde 2019
        </p>
        <h1 class="max-w-5xl text-balance text-6xl font-black uppercase leading-[0.82] sm:text-8xl lg:text-9xl" style="font-family: 'Gobold High', sans-serif;">
          El club<br />
          <span class="text-primary">en primera</span><br />
          persona.
        </h1>
        <div class="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <p class="max-w-xl text-pretty text-base leading-relaxed text-white/85 sm:text-lg">
            Somos equipo dentro y fuera de la cancha. Una historia hecha de jugadoras, familias, goles y todo lo que vivimos juntas.
          </p>
          <a
            href="#galeria"
            class="inline-flex min-h-12 w-fit items-center gap-3 border-b-2 border-primary pb-2 text-sm font-black uppercase tracking-[0.12em] text-white transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            Explorar el álbum
            <span aria-hidden="true" class="text-xl">↓</span>
          </a>
        </div>
      </div>
    </section>

    <CuentaRegresivaAniversario />

    <section id="galeria" class="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pb-28 lg:px-12">
      <div class="mb-10 flex flex-wrap items-end justify-between gap-5 border-b border-white/15 pb-6">
        <div>
          <p class="mb-2 text-xs font-black uppercase tracking-[0.2em] text-primary">Un club, muchas historias</p>
          <h2 class="text-balance text-3xl font-black uppercase sm:text-5xl" style="font-family: 'Gobold High', sans-serif;">
            Mirá de cerca
          </h2>
        </div>
        <p class="text-sm font-bold tabular-nums text-white/55">{{ fotos.length }} momentos</p>
      </div>

      <nav class="mb-8 flex flex-wrap gap-2" aria-label="Filtrar fotos por categoría">
        <button
          v-for="categoria in categorias"
          :key="categoria.id"
          type="button"
          :aria-pressed="categoriaActiva === categoria.id"
          class="min-h-11 shrink-0 rounded-full border px-5 text-xs font-black uppercase tracking-[0.12em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :class="categoriaActiva === categoria.id
            ? 'border-primary bg-primary text-[#06100f]'
            : 'border-white/20 text-white/70 hover:border-white/60 hover:text-white'"
          @click="categoriaActiva = categoria.id"
        >
          {{ categoria.nombre }}
        </button>
      </nav>

      <p v-if="errorGalerias" class="mb-6 rounded-xl border border-red-300/30 bg-red-950/40 p-4 text-sm text-red-100" role="alert">
        No pudimos cargar los álbumes adicionales desde el sitio. Las fotos de esta página siguen disponibles.
        <button
          type="button"
          class="ml-2 min-h-11 font-bold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          @click="cargarGalerias"
        >
          Reintentar
        </button>
      </p>
      <p v-else-if="cargandoGalerias" class="mb-6 text-sm text-white/55" role="status">
        Cargando álbumes del club…
      </p>

      <div
        v-if="fotosFiltradas.length"
        class="columns-2 gap-3 sm:gap-4 lg:columns-3"
      >
        <button
          v-for="foto in fotosFiltradas"
          :key="foto.id"
          type="button"
          :aria-label="`Ampliar foto: ${foto.titulo}`"
          class="group relative mb-3 inline-block w-full break-inside-avoid overflow-hidden bg-[#151a1b] text-left focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-primary sm:mb-4"
          @click="abrirFoto(foto)"
        >
          <img
            :src="foto.url"
            :alt="foto.alt"
            loading="lazy"
            decoding="async"
            class="block h-auto w-full object-contain"
          />
          <span class="absolute inset-0 bg-black/0 transition-colors duration-200 group-hover:bg-black/25" aria-hidden="true"></span>
          <span class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-black/65 p-4 sm:p-5">
            <span>
              <span class="block text-[10px] font-black uppercase tracking-[0.18em] text-primary">{{ etiquetaCategoria(foto.categoria) }}</span>
              <span class="mt-1 block text-sm font-black uppercase text-white sm:text-base">{{ foto.titulo }}</span>
            </span>
            <span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-full border border-white/50 text-lg text-white">↗</span>
          </span>
        </button>
      </div>

      <div v-else class="border border-dashed border-white/20 px-6 py-16 text-center">
        <p class="text-lg font-bold text-white">Todavía no hay fotos en esta categoría.</p>
        <button
          type="button"
          class="mt-5 min-h-11 rounded-full border border-primary px-5 text-xs font-black uppercase text-primary hover:bg-primary hover:text-[#06100f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          @click="categoriaActiva = 'todas'"
        >
          Ver todas las fotos
        </button>
      </div>
    </section>

    <footer class="border-t border-white/15 px-5 py-14 text-center sm:px-8">
      <p class="text-xs font-black uppercase tracking-[0.22em] text-primary">CD Vikingas</p>
      <p class="mx-auto mt-4 max-w-3xl text-balance text-3xl font-black uppercase leading-tight sm:text-5xl" style="font-family: 'Gobold High', sans-serif;">
        El fútbol nos reúne.<br />El equipo nos hace familia.
      </p>
    </footer>

    <dialog
      ref="dialogoFoto"
      class="m-auto max-h-[92dvh] w-[min(96vw,1280px)] max-w-none overflow-hidden border border-white/15 bg-[#080b0c] p-0 text-white backdrop:bg-black/90"
      aria-label="Foto ampliada"
      @cancel.prevent="cerrarFoto"
      @close="fotoSeleccionada = null"
      @click.self="cerrarFoto"
      @keydown="manejarTeclasFoto"
    >
      <div v-if="fotoSeleccionada" class="relative grid max-h-[92dvh] grid-rows-[1fr_auto]">
        <button
          type="button"
          class="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full bg-black/75 text-2xl text-white hover:bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          aria-label="Cerrar foto ampliada"
          @click="cerrarFoto"
        >
          ×
        </button>
        <img
          :src="fotoSeleccionada.url"
          :alt="fotoSeleccionada.alt"
          class="max-h-[78dvh] w-full object-contain"
        />
        <div class="flex min-h-16 items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            class="min-h-11 min-w-11 rounded-full border border-white/25 px-4 text-sm font-bold hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            aria-label="Ver foto anterior"
            @click="navegarFoto(-1)"
          >
            <span aria-hidden="true">←</span><span class="sr-only">Anterior</span>
          </button>
          <p class="text-center">
            <span class="block text-[10px] font-black uppercase tracking-[0.18em] text-primary">{{ etiquetaCategoria(fotoSeleccionada.categoria) }}</span>
            <span class="mt-1 block text-sm font-bold">{{ fotoSeleccionada.titulo }}</span>
          </p>
          <button
            type="button"
            class="min-h-11 min-w-11 rounded-full border border-white/25 px-4 text-sm font-bold hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            aria-label="Ver foto siguiente"
            @click="navegarFoto(1)"
          >
            <span aria-hidden="true">→</span><span class="sr-only">Siguiente</span>
          </button>
        </div>
      </div>
    </dialog>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { obtenerGalerias } from '../firebase/galerias';
import CuentaRegresivaAniversario from '../components/CuentaRegresivaAniversario.vue';

const categorias = [
  { id: 'todas', nombre: 'Todas' },
  { id: 'club', nombre: 'El club' },
  { id: 'serie-b', nombre: 'Serie B' },
  { id: 'serie-c', nombre: 'Serie C' },
  { id: 'escuela', nombre: 'Escuela' },
  { id: 'retratos', nombre: 'Retratos' }
];

const fotosLocales = [
  { id: 'club', archivo: 'foto-club.webp', categoria: 'club', titulo: 'Vikingas, juntas', alt: 'Jugadoras y comunidad de CD Vikingas reunidas en la cancha' },
  { id: 'serie-b-portada', archivo: 'serie-b-principal.webp', categoria: 'serie-b', titulo: 'Serie B · el equipo', alt: 'Jugadoras de la Serie B de CD Vikingas' },
  { id: 'serie-c-portada', archivo: 'serie-c-principal.webp', categoria: 'serie-c', titulo: 'Serie C · el equipo', alt: 'Jugadoras de la Serie C de CD Vikingas' },
  { id: 'escuela', archivo: 'escuela.webp', categoria: 'escuela', titulo: 'Escuela formativa', alt: 'Jugadoras de la Escuela Formativa Vikingas en la cancha' },
  { id: 'escuela-2', archivo: 'escuela-2.webp', categoria: 'escuela', titulo: 'Crecer jugando', alt: 'Equipo de la Escuela Formativa Vikingas' },
  { id: 'grupo-serie-b', archivo: 'foto-4personas-serieb.webp', categoria: 'serie-b', titulo: 'Serie B · compañeras', alt: 'Compañeras de la Serie B posando juntas' },
  { id: 'grupo-serie-c', archivo: 'foto-4personas-seriec.webp', categoria: 'serie-c', titulo: 'Serie C · compañeras', alt: 'Compañeras de la Serie C posando juntas' },
  { id: 'grupo-dos', archivo: 'foto-dos-personas.webp', categoria: 'club', titulo: 'Dentro y fuera de cancha', alt: 'Dos integrantes del club compartiendo un momento' },
  { id: 'grupo-dos-1', archivo: 'foto-dos-personas-1.webp', categoria: 'club', titulo: 'Somos equipo', alt: 'Integrantes de Vikingas juntas en la cancha' },
  { id: 'grupo-dos-2', archivo: 'foto-dos-personas-2.webp', categoria: 'club', titulo: 'Una misma camiseta', alt: 'Compañeras de Vikingas en un retrato grupal' },
  { id: 'grupo-dos-3', archivo: 'foto-dos-personas-3.webp', categoria: 'club', titulo: 'La fuerza del grupo', alt: 'Integrantes del club posando juntas' },
  { id: 'retrato-1', archivo: 'foto-individual.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato individual de una jugadora Vikinga' },
  { id: 'retrato-2', archivo: 'foto-individual-2.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato de una jugadora de CD Vikingas' },
  { id: 'retrato-3', archivo: 'foto-individual-3.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato individual de una jugadora de Vikingas' },
  { id: 'retrato-4', archivo: 'foto-individual-4.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato individual de una futbolista Vikinga' },
  { id: 'retrato-5', archivo: 'foto-individual-5.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato de una integrante de CD Vikingas' },
  { id: 'retrato-6', archivo: 'foto-individual-6.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato de una jugadora Vikinga con su camiseta' },
  { id: 'retrato-7', archivo: 'foto-individual-7.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato individual de una futbolista de Vikingas' },
  { id: 'retrato-8', archivo: 'foto-individual-8.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato individual de una jugadora de CD Vikingas' },
  { id: 'retrato-9', archivo: 'foto-individual-9.webp', categoria: 'retratos', titulo: 'Retrato Vikinga', alt: 'Retrato de una integrante del club Vikingas' }
].map((foto) => ({
  ...foto,
  url: `/fotos-vikingas/${foto.archivo}`
}));

const galerias = ref([]);
const cargandoGalerias = ref(false);
const errorGalerias = ref(false);
const categoriaActiva = ref('todas');
const dialogoFoto = ref(null);
const fotoSeleccionada = ref(null);

const clasificarGaleria = (galeria, foto) => {
  const texto = `${galeria?.titulo || ''} ${galeria?.descripcion || ''} ${foto?.nombre || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (/\bserie\s*c\b|\bseriec\b/.test(texto)) return 'serie-c';
  if (/\bserie\s*b\b|\bascenso\b/.test(texto)) return 'serie-b';
  if (/\bescuela\b|\bformativa\b/.test(texto)) return 'escuela';
  if (/\bindividual\b|\bretrato\b/.test(texto)) return 'retratos';
  return 'club';
};

const fotosAdicionales = computed(() => galerias.value.flatMap((galeria) =>
  (Array.isArray(galeria.fotos) ? galeria.fotos : [])
    .filter((foto) => typeof foto?.url === 'string' && foto.url.trim())
    .map((foto, indice) => ({
      id: `galeria-${galeria.id}-${indice}`,
      url: foto.url,
      categoria: clasificarGaleria(galeria, foto),
      titulo: foto.nombre || galeria.titulo || 'Álbum Vikingas',
      alt: `${galeria.titulo || 'Álbum Vikingas'} · ${foto.nombre || 'foto del club'}`
    }))
));

const fotos = computed(() => [...fotosLocales, ...fotosAdicionales.value]);
const fotosFiltradas = computed(() => categoriaActiva.value === 'todas'
  ? fotos.value
  : fotos.value.filter((foto) => foto.categoria === categoriaActiva.value)
);

const etiquetaCategoria = (categoria) => categorias.find((item) => item.id === categoria)?.nombre || 'El club';

const cargarGalerias = async () => {
  cargandoGalerias.value = true;
  errorGalerias.value = false;

  try {
    galerias.value = await obtenerGalerias();
  } catch (error) {
    errorGalerias.value = true;
    console.error('Error al cargar galerías de Fotos:', error);
  } finally {
    cargandoGalerias.value = false;
  }
};

const abrirFoto = (foto) => {
  fotoSeleccionada.value = foto;
  dialogoFoto.value?.showModal();
};

const cerrarFoto = () => {
  if (dialogoFoto.value?.open) dialogoFoto.value.close();
};

const navegarFoto = (direccion) => {
  const indiceActual = fotosFiltradas.value.findIndex((foto) => foto.id === fotoSeleccionada.value?.id);
  if (indiceActual < 0 || fotosFiltradas.value.length < 2) return;

  const siguienteIndice = (indiceActual + direccion + fotosFiltradas.value.length) % fotosFiltradas.value.length;
  fotoSeleccionada.value = fotosFiltradas.value[siguienteIndice];
};

const manejarTeclasFoto = (evento) => {
  if (evento.key === 'Escape') {
    evento.preventDefault();
    cerrarFoto();
  } else if (evento.key === 'ArrowLeft') {
    evento.preventDefault();
    navegarFoto(-1);
  } else if (evento.key === 'ArrowRight') {
    evento.preventDefault();
    navegarFoto(1);
  }
};

onMounted(cargarGalerias);
</script>
