<template>
  <Teleport to="body">
    <dialog
      ref="dialogRef"
      class="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md rounded-2xl border-0 border-t-4 border-primary bg-white p-0 text-gray-950 shadow-2xl backdrop:bg-black/70"
      aria-labelledby="aviso-mensualidad-titulo"
      aria-describedby="aviso-mensualidad-mensaje"
    >
      <div class="space-y-5 p-6 sm:p-8">
        <div>
          <p class="text-xs font-black uppercase text-primary">Aviso de mensualidad</p>
          <h2 id="aviso-mensualidad-titulo" class="mt-2 text-2xl font-black text-balance">
            Recuerda tu mensualidad
          </h2>
        </div>
        <p id="aviso-mensualidad-mensaje" class="text-base font-semibold text-pretty text-gray-700">
          Recuerda pagar tu mensualidad :)
        </p>
        <button
          type="button"
          class="min-h-11 w-full rounded-xl bg-primary px-5 py-3 font-black text-white hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          @click="cerrarAviso"
        >
          Entendido
        </button>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue';
import { jugadoraAuthUser, jugadoraData, authReady } from '../firebase/jugadorasAuth';
import { obtenerEstadoPagoJugadora } from '../firebase/pagosMensualidad';

const dialogRef = ref(null);
let uidConsultado = null;

const cerrarAviso = () => {
  dialogRef.value?.close();
};

watch(
  [jugadoraAuthUser, jugadoraData, authReady],
  async ([usuario, perfil, autenticacionLista]) => {
    if (!usuario) {
      uidConsultado = null;
      return;
    }

    if (!autenticacionLista || perfil?.id !== usuario.uid || uidConsultado === usuario.uid) return;
    uidConsultado = usuario.uid;

    try {
      const resultado = await obtenerEstadoPagoJugadora();
      if (jugadoraAuthUser.value?.uid !== usuario.uid || resultado?.atrasada !== true) return;

      await nextTick();
      if (dialogRef.value && !dialogRef.value.open) {
        dialogRef.value.showModal();
      }
    } catch (error) {
      console.error('Error consultando el recordatorio de mensualidad:', error);
    }
  },
  { immediate: true }
);
</script>
