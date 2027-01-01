<template>
  <div class="min-h-screen bg-black">
    <EntrenamientosHeader :equipo="equipoSeleccionado" @logout="handleLogout" />


    <div v-if="bannerMensualidad.activo" class="mx-auto mt-2 mb-7 max-w-6xl px-4 sm:mt-3 sm:px-6">
      <div class="rounded-2xl border-2 border-red-300/40 bg-linear-to-r from-red-600 via-rose-500 to-red-600 p-3 text-white shadow-2xl sm:p-5">
        <div class="flex items-start gap-3">
          <div class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/20 sm:size-10">
            <ExclamationTriangleIcon class="size-5 animate-pulse sm:size-6" />
          </div>
          <div class="flex-1">
            <p class="text-[11px] sm:text-xs font-black uppercase tracking-wider text-white/90">Importante</p>
            <p class="mt-1 text-xs font-500 leading-tight sm:text-lg">{{ bannerMensualidad.mensaje }}</p>
          </div>
        </div>
      </div>
    </div>

 

    <div class="xl:mx-auto xl:max-w-7xl xl:grid xl:grid-cols-[1fr_360px] xl:items-start xl:gap-8 xl:px-4">
    <div class="xl:col-start-1 xl:min-w-0">
    <div v-if="!esAdmin && jugadoraAuthUser?.uid && jugadoraData" class="mx-auto mt-2 max-w-6xl space-y-4 px-4 sm:mt-4 sm:px-6">
      <EncuestasEntrenamiento />
      <CuestionarioBienestar
        :entrenamientos="entrenamientos"
        :equipo="equipoSeleccionado"
        :jugadora-id="jugadoraAuthUser.uid"
        :jugadora-nombre="nombreCompletoJugadora"
      />
    </div>


    <!-- Contenido -->
    <div class="mx-auto max-w-6xl p-4 sm:p-6">
      <div class="grid gap-5">
        <div class="space-y-5">
          <FeedbackPendientes :feedbacks="feedbacksPendientes" @open="abrirModalFeedback" />
          <SugerenciaClubForm
            v-model="mensajeSugerenciaClub"
            :enviando="enviandoSugerenciaClub"
            :cargando="cargandoMurosMensajes"
            :mensajes="murosMensajes"
            :jugadora-id="jugadoraAuthUser?.uid || ''"
            @submit="enviarSugerenciaClubDesdeFormulario"
            @like="alternarLikeMensajeClub"
          />
        </div>

        <aside class="xl:hidden">
          <ResumenJugadoraEntrenamientos
            :jugadora="jugadoraData"
            :racha="rachaReciente"
            :cumpleanios-hoy="cumpleaniosHoy"
            :proximo-cumpleanios="proximoCumpleanios"
            :estadisticas="estadisticasJugadora"
            :cargando-estadisticas="cargandoEstadisticasJugadora || primeraCarga"
            :error-estadisticas="errorEstadisticasJugadora"
            :anio-estadisticas="anioEstadisticasSeleccionado"
            :anios-estadisticas="aniosEstadisticasDisponibles"
            @cambiar-anio-estadisticas="anioEstadisticasSeleccionado = $event"
            @reintentar-estadisticas="recargarEstadisticasJugadora"
            :porcentaje-asistencia="porcentajeAsistencia"
          />
        </aside>
      </div>

      <div class="mt-5 sm:mt-6">
        <SelectorEquipoEntrenamientos
          :seleccionado="equipoSeleccionado"
          :equipos-disponibles="equiposDisponibles"
          @change="cambiarEquipo"
        />
      </div>

      <section
        v-if="cargandoEventosClub || errorEventosClub || eventosClubVisibles.length > 0"
        class="mt-4 sm:mt-6"
        aria-labelledby="eventos-club-jugadora"
      >
        <div class="mb-3 flex items-end justify-between gap-3">
          <div>
            <p class="text-xs font-black uppercase tracking-[0.18em] text-amber-300">Agenda Vikingas</p>
            <h2 id="eventos-club-jugadora" class="mt-1 text-xl font-black text-white sm:text-2xl">Eventos del club</h2>
          </div>
        </div>

        <p v-if="cargandoEventosClub" class="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70" role="status">
          Cargando eventos del club...
        </p>
        <div v-else-if="errorEventosClub" class="rounded-xl border border-red-300/40 bg-red-950/50 p-4 text-sm text-red-100" role="alert">
          <p>No se pudieron cargar los eventos: {{ errorEventosClub }}</p>
          <button
            type="button"
            class="mt-2 min-h-11 font-bold underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            @click="cargarEventosClub"
          >
            Reintentar
          </button>
        </div>
        <div v-else class="grid gap-3 sm:grid-cols-2">
          <article
            v-for="evento in eventosClubVisibles"
            :key="evento.id"
            :class="evento.tipo === 'aniversario'
              ? 'border-amber-400 bg-amber-50'
              : 'border-gray-200 bg-white'"
            class="rounded-2xl border-2 p-4 shadow-lg sm:p-5"
          >
            <div class="flex items-start gap-3">
              <div
                :class="evento.tipo === 'aniversario' ? 'bg-amber-200 text-amber-950' : 'bg-slate-100 text-slate-700'"
                class="flex size-11 shrink-0 items-center justify-center rounded-xl"
              >
                <component :is="evento.tipo === 'aniversario' ? CakeIcon : SparklesIcon" class="size-6" aria-hidden="true" />
              </div>
              <div class="min-w-0 flex-1">
                <span v-if="evento.tipo === 'aniversario'" class="mb-1 inline-flex rounded-full bg-amber-200 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-amber-950">
                  Aniversario del club
                </span>
                <p class="text-xs font-bold uppercase tracking-wide text-gray-500">{{ evento.tipo === 'aniversario' ? 'Celebración' : 'Evento del club' }}</p>
                <h3 class="mt-1 text-lg font-black leading-tight text-gray-950">{{ evento.titulo }}</h3>
                <p class="mt-2 text-sm font-semibold text-gray-700">{{ formatearFecha(evento.fechaObjetivo) }}</p>
                <p v-if="evento.hora" class="mt-1 text-sm text-gray-600">A las {{ evento.hora }}</p>
                <p v-if="evento.lugar" class="mt-2 text-sm text-gray-700">{{ evento.lugar }}</p>
                <p v-if="evento.descripcion" class="mt-3 text-sm leading-relaxed text-gray-700">{{ evento.descripcion }}</p>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- Loading -->
      <div v-if="isLoading || primeraCarga" class="flex flex-col items-center justify-center py-20">
        <div class="relative">
          <div class="animate-spin rounded-full h-16 w-16 border-b-4 border-primary"></div>
          <div class="animate-ping absolute inset-0 rounded-full h-16 w-16 border-b-4 border-primary opacity-20"></div>
        </div>
        <p class="text-white mt-6 text-lg font-semibold">Cargando entrenamientos...</p>
        <p class="text-gray-300 mt-2 text-sm">Esto puede tomar unos segundos</p>
      </div>

      <!-- Sin entrenamientos -->
      <div v-else-if="entrenamientosFiltered.length === 0 && eventosClubVisibles.length === 0 && !errorEventosClub" class="bg-white rounded-lg shadow p-12 text-center">
        <p class="text-gray-500 text-lg">No hay eventos disponibles en este momento</p>
      </div>

      <!-- Lista de entrenamientos -->
      <div v-if="!primeraCarga && entrenamientosFiltered.length > 0" class="mt-3 sm:mt-6">
        <div v-if="entrenamientosFiltered.length === 1" class="grid grid-cols-1 gap-6">
          <div
            v-for="entrenamiento in entrenamientosFiltered"
            :key="entrenamiento.id"
            class="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col h-full"
          >
            <div :class="[
              'px-6 py-4 border-b-2 flex items-center justify-between',
              entrenamiento.tipo?.toLowerCase() === 'partido' || entrenamiento.tipo?.toLowerCase() === 'amistoso'
                ? 'bg-red-50 border-red-200'
                : 'bg-blue-50 border-blue-200'
            ]">
              <div class="flex items-center gap-3">
                <div :class="[
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  entrenamiento.tipo?.toLowerCase() === 'partido' || entrenamiento.tipo?.toLowerCase() === 'amistoso'
                    ? 'bg-red-100 text-red-600'
                    : 'bg-blue-100 text-blue-600'
                ]">
                  <TrophyIcon v-if="entrenamiento.tipo?.toLowerCase() === 'partido'" class="w-5 h-5" />
                  <CheckCircleIcon v-else-if="entrenamiento.tipo?.toLowerCase() === 'amistoso'" class="w-5 h-5" />
                  <FireIcon v-else class="w-5 h-5" />
                </div>
                <div>
                  <p :class="[
                    'text-xs font-bold uppercase tracking-wide',
                    entrenamiento.tipo?.toLowerCase() === 'partido' || entrenamiento.tipo?.toLowerCase() === 'amistoso'
                      ? 'text-red-700'
                      : 'text-blue-700'
                  ]">
                    {{ entrenamiento.tipo || 'Evento' }}
                  </p>
                </div>
              </div>
              <span v-if="!entrenamiento.eventoInformativo" :class="[
                'hidden sm:inline px-3 py-1 rounded-full text-xs font-bold',
                estadoInscripcion[entrenamiento.id] === 'confirmada'
                  ? 'bg-green-100 text-green-700'
                  : estadoInscripcion[entrenamiento.id] === 'baja'
                  ? 'bg-red-100 text-red-700'
                  : estadoInscripcion[entrenamiento.id] === 'pendiente'
                  ? 'bg-yellow-100 text-yellow-700'
                  : 'bg-gray-100 text-gray-700'
              ]">
                {{ 
                  estadoInscripcion[entrenamiento.id] === 'confirmada' ? '✓ Confirmada' :
                  estadoInscripcion[entrenamiento.id] === 'baja' ? '✗ Baja' :
                  estadoInscripcion[entrenamiento.id] === 'pendiente' ? '⏳ Pendiente' :
                  'Sin respuesta'
                }}
              </span>
              <span v-else class="hidden sm:inline px-3 py-1 rounded-full text-xs font-bold bg-cyan-100 text-cyan-700">
                ℹ️ Informativo
              </span>
            </div>

            <div class="p-6 flex flex-col flex-grow">
              <div class="mb-4 flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                  <UserGroupIcon class="w-3.5 h-3.5" />
                  {{ contarConfirmadas(entrenamiento.id) }} confirmada{{ contarConfirmadas(entrenamiento.id) === 1 ? '' : 's' }}
                </span>
                <span v-if="obtenerMvpGanadora(entrenamiento)" class="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-800 border border-yellow-300">
                  <TrophyIcon class="w-3.5 h-3.5" />
                  MVP: {{ obtenerMvpGanadora(entrenamiento).nombre }}
                </span>
              </div>

              <h3 class="text-lg font-bold text-gray-900 mb-2 sm:mb-4 line-clamp-2 min-h-14">{{ entrenamiento.nombre }}</h3>

              <div v-if="!entrenamiento.eventoInformativo" class="mb-4 sm:hidden">
                <span :class="[
                  'inline-block px-3 py-1 rounded-full text-xs font-bold',
                  estadoInscripcion[entrenamiento.id] === 'confirmada'
                    ? 'bg-green-100 text-green-700'
                    : estadoInscripcion[entrenamiento.id] === 'baja'
                    ? 'bg-red-100 text-red-700'
                    : estadoInscripcion[entrenamiento.id] === 'pendiente'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-gray-100 text-gray-700'
                ]">
                  {{ 
                    estadoInscripcion[entrenamiento.id] === 'confirmada' ? '✓ Confirmada' :
                    estadoInscripcion[entrenamiento.id] === 'baja' ? '✗ Baja' :
                    estadoInscripcion[entrenamiento.id] === 'pendiente' ? '⏳ Pendiente' :
                    'Sin respuesta'
                  }}
                </span>
              </div>
              <div v-else class="mb-4 sm:hidden">
                <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-cyan-100 text-cyan-700">
                  ℹ️ Informativo
                </span>
              </div>

              <div class="space-y-3 mb-6 text-sm">
                <div class="flex items-start gap-3">
                  <CalendarIcon class="w-5 h-5 text-primary-dark mt-0.5 flex-shrink-0" />
                  <div class="flex-1">
                    <p class="text-gray-500 text-xs uppercase tracking-wide font-bold">Fecha</p>
                    <p class="text-gray-900 font-semibold">{{ formatearFecha(entrenamiento.fecha) }}</p>
                  </div>
                </div>
                
                <div class="flex items-start gap-3">
                  <ClockIcon class="w-5 h-5 text-primary-dark mt-0.5 flex-shrink-0" />
                  <div class="flex-1">
                    <p class="text-gray-500 text-xs uppercase tracking-wide font-bold">Hora</p>
                    <p class="text-gray-900 font-semibold">
                      {{ entrenamiento.hora }}<template v-if="entrenamiento.horaFin"> - {{ entrenamiento.horaFin }}</template>
                    </p>
                  </div>
                </div>
                
                <div class="flex items-start gap-3">
                  <MapPinIcon class="w-5 h-5 text-primary-dark mt-0.5 flex-shrink-0" />
                  <div class="flex-1">
                    <p class="text-gray-500 text-xs uppercase tracking-wide font-bold">Lugar</p>
                    <p class="text-gray-900 font-semibold line-clamp-2">{{ entrenamiento.lugar }}</p>
                  </div>
                </div>
              </div>

              <p class="text-gray-600 text-sm mb-6 line-clamp-3 flex-grow">{{ entrenamiento.descripcion }}</p>

              <div class="space-y-2 mb-6">
                <div v-if="entrenamiento.esConvocatoria && !esConvocada(entrenamiento)" class="p-3 bg-red-50 rounded-lg border border-red-200 flex items-start gap-2">
                  <NoSymbolIcon class="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                  <p class="text-xs text-red-700 font-semibold">No estás en la lista de convocadas</p>
                </div>
                <div v-if="jugadoraRestringidaPorEstado" class="p-3 bg-slate-100 rounded-lg border border-slate-300 flex items-start gap-2">
                  <NoSymbolIcon class="w-4 h-4 text-slate-600 mt-0.5 flex-shrink-0" />
                  <p class="text-xs text-slate-700 font-semibold">{{ mensajeBloqueoPorEstado }}</p>
                </div>
                <div v-else-if="entrenamiento.esConvocatoria && esConvocada(entrenamiento) && !estaInscrita(entrenamiento.id)" class="p-3 bg-purple-50 rounded-lg border border-purple-200 flex items-start gap-2">
                  <CheckCircleIcon class="w-4 h-4 text-purple-600 mt-0.5 flex-shrink-0" />
                  <p class="text-xs text-purple-700 font-semibold">¡Has sido convocada! Confirma tu asistencia</p>
                </div>
                <div v-if="fechaPasada(entrenamiento)" class="p-3 bg-gray-100 rounded-lg border border-gray-300 flex items-start gap-2">
                  <ExclamationTriangleIcon class="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
                  <p class="text-xs text-gray-700 font-semibold">Este evento ya finalizó</p>
                </div>
              </div>

              <div v-if="!entrenamiento.eventoInformativo" class="flex flex-col gap-2 mt-auto">
                <div class="flex gap-2">
                  <button
                    v-if="estadoInscripcion[entrenamiento.id] === 'confirmada'"
                    @click="abrirModalBaja(entrenamiento)"
                    :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || fechaPasada(entrenamiento) || (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin)"
                    class="flex-1 px-3 py-2.5 rounded-lg font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-1 bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ArrowPathIcon class="w-4 h-4" />
                    Cambiar estado
                  </button>
                  <button
                    v-else-if="estadoInscripcion[entrenamiento.id] === 'baja'"
                    @click="handleInscribirse(entrenamiento)"
                    :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || inscripcionCerrada(entrenamiento) || (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin)"
                    class="flex-1 px-3 py-2.5 rounded-lg font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-1 bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ArrowPathIcon class="w-4 h-4" />
                    Cambiar estado
                  </button>
                  <button
                    v-else
                    @click="handleInscribirse(entrenamiento)"
                    :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || inscripcionCerrada(entrenamiento) || (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin)"
                    class="flex-1 px-3 py-2.5 rounded-lg font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-1 bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckIcon class="w-4 h-4" />
                    Confirmar
                  </button>
                  <button
                    v-if="!estaInscrita(entrenamiento.id) && estadoInscripcion[entrenamiento.id] !== 'baja'"
                    @click="abrirModalBaja(entrenamiento)"
                    :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || fechaPasada(entrenamiento) || (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin)"
                    class="flex-1 px-3 py-2.5 rounded-lg font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-1 bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <XMarkIcon class="w-4 h-4" />
                    Baja
                  </button>
                </div>
                <button
                  @click="verDetalles(entrenamiento)"
                  class="w-full px-3 py-2.5 border-2 border-primary text-primary rounded-lg font-bold hover:bg-primary hover:text-white transition-all text-sm cursor-pointer flex items-center justify-center gap-1"
                >
                  <ClipboardDocumentListIcon class="w-4 h-4" />
                 Ver Detalles
                </button>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="space-y-4">
          <div ref="eventosCarrusel" class="flex items-stretch gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:pb-0 [&::-webkit-scrollbar]:hidden">
            <div
              v-for="entrenamiento in entrenamientosFiltered"
              :key="entrenamiento.id"
              class="min-w-[285px] max-w-[320px] flex-1 snap-start bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col h-full md:min-w-0 md:max-w-none md:w-full"
            >
              <div :class="[
                'px-6 py-4 border-b-2 flex items-center justify-between',
                entrenamiento.tipo?.toLowerCase() === 'partido' || entrenamiento.tipo?.toLowerCase() === 'amistoso'
                  ? 'bg-red-50 border-red-200'
                  : 'bg-blue-50 border-blue-200'
              ]">
                <div class="flex items-center gap-3">
                  <div :class="[
                    'w-10 h-10 rounded-lg flex items-center justify-center',
                    entrenamiento.tipo?.toLowerCase() === 'partido' || entrenamiento.tipo?.toLowerCase() === 'amistoso'
                      ? 'bg-red-100 text-red-600'
                      : 'bg-blue-100 text-blue-600'
                  ]">
                    <TrophyIcon v-if="entrenamiento.tipo?.toLowerCase() === 'partido'" class="w-5 h-5" />
                    <CheckCircleIcon v-else-if="entrenamiento.tipo?.toLowerCase() === 'amistoso'" class="w-5 h-5" />
                    <FireIcon v-else class="w-5 h-5" />
                  </div>
                  <div>
                    <p :class="[
                      'text-xs font-bold uppercase tracking-wide',
                      entrenamiento.tipo?.toLowerCase() === 'partido' || entrenamiento.tipo?.toLowerCase() === 'amistoso'
                        ? 'text-red-700'
                        : 'text-blue-700'
                    ]">
                      {{ entrenamiento.tipo || 'Evento' }}
                    </p>
                  </div>
                </div>
                <span v-if="!entrenamiento.eventoInformativo" :class="[
                  'hidden sm:inline px-3 py-1 rounded-full text-xs font-bold',
                  estadoInscripcion[entrenamiento.id] === 'confirmada'
                    ? 'bg-green-100 text-green-700'
                    : estadoInscripcion[entrenamiento.id] === 'baja'
                    ? 'bg-red-100 text-red-700'
                    : estadoInscripcion[entrenamiento.id] === 'pendiente'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-gray-100 text-gray-700'
                ]">
                  {{
                    estadoInscripcion[entrenamiento.id] === 'confirmada' ? '✓ Confirmada' :
                    estadoInscripcion[entrenamiento.id] === 'baja' ? '✗ Baja' :
                    estadoInscripcion[entrenamiento.id] === 'pendiente' ? '⏳ Pendiente' :
                    'Sin respuesta'
                  }}
                </span>
                <span v-else class="hidden sm:inline px-3 py-1 rounded-full text-xs font-bold bg-cyan-100 text-cyan-700">
                  ℹ️ Informativo
                </span>
              </div>

              <div class="p-6 flex flex-col flex-grow">
                <div class="mb-4 flex flex-wrap items-center gap-2">
                  <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
                    <UserGroupIcon class="w-3.5 h-3.5" />
                    {{ contarConfirmadas(entrenamiento.id) }} confirmada{{ contarConfirmadas(entrenamiento.id) === 1 ? '' : 's' }}
                  </span>
                  <span v-if="obtenerMvpGanadora(entrenamiento)" class="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-yellow-800 border border-yellow-300">
                    <TrophyIcon class="w-3.5 h-3.5" />
                    MVP: {{ obtenerMvpGanadora(entrenamiento).nombre }}
                  </span>
                </div>

                <h3 class="text-lg font-bold text-gray-900 mb-2 sm:mb-4 line-clamp-2 min-h-14">{{ entrenamiento.nombre }}</h3>

                <div v-if="!entrenamiento.eventoInformativo" class="mb-4 sm:hidden">
                  <span :class="[
                    'inline-block px-3 py-1 rounded-full text-xs font-bold',
                    estadoInscripcion[entrenamiento.id] === 'confirmada'
                      ? 'bg-green-100 text-green-700'
                      : estadoInscripcion[entrenamiento.id] === 'baja'
                      ? 'bg-red-100 text-red-700'
                      : estadoInscripcion[entrenamiento.id] === 'pendiente'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-gray-100 text-gray-700'
                  ]">
                    {{
                      estadoInscripcion[entrenamiento.id] === 'confirmada' ? '✓ Confirmada' :
                      estadoInscripcion[entrenamiento.id] === 'baja' ? '✗ Baja' :
                      estadoInscripcion[entrenamiento.id] === 'pendiente' ? '⏳ Pendiente' :
                      'Sin respuesta'
                    }}
                  </span>
                </div>
                <div v-else class="mb-4 sm:hidden">
                  <span class="inline-block px-3 py-1 rounded-full text-xs font-bold bg-cyan-100 text-cyan-700">
                    ℹ️ Informativo
                  </span>
                </div>

                <div class="space-y-3 mb-6 text-sm">
                  <div class="flex items-start gap-3">
                    <CalendarIcon class="w-5 h-5 text-primary-dark mt-0.5 flex-shrink-0" />
                    <div class="flex-1">
                      <p class="text-gray-500 text-xs uppercase tracking-wide font-bold">Fecha</p>
                      <p class="text-gray-900 font-semibold">{{ formatearFecha(entrenamiento.fecha) }}</p>
                    </div>
                  </div>
                  
                  <div class="flex items-start gap-3">
                    <ClockIcon class="w-5 h-5 text-primary-dark mt-0.5 flex-shrink-0" />
                    <div class="flex-1">
                      <p class="text-gray-500 text-xs uppercase tracking-wide font-bold">Hora</p>
                      <p class="text-gray-900 font-semibold">
                        {{ entrenamiento.hora }}<template v-if="entrenamiento.horaFin"> - {{ entrenamiento.horaFin }}</template>
                      </p>
                    </div>
                  </div>
                  
                  <div class="flex items-start gap-3">
                    <MapPinIcon class="w-5 h-5 text-primary-dark mt-0.5 flex-shrink-0" />
                    <div class="flex-1">
                      <p class="text-gray-500 text-xs uppercase tracking-wide font-bold">Lugar</p>
                      <p class="text-gray-900 font-semibold line-clamp-2">{{ entrenamiento.lugar }}</p>
                    </div>
                  </div>
                </div>

                <p class="text-gray-600 text-sm mb-6 line-clamp-3 flex-grow">{{ entrenamiento.descripcion }}</p>

                <div class="space-y-2 mb-6">
                  <div v-if="entrenamiento.esConvocatoria && !esConvocada(entrenamiento)" class="p-3 bg-red-50 rounded-lg border border-red-200 flex items-start gap-2">
                    <NoSymbolIcon class="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                    <p class="text-xs text-red-700 font-semibold">No estás en la lista de convocadas</p>
                  </div>
                  <div v-if="jugadoraRestringidaPorEstado" class="p-3 bg-slate-100 rounded-lg border border-slate-300 flex items-start gap-2">
                    <NoSymbolIcon class="w-4 h-4 text-slate-600 mt-0.5 flex-shrink-0" />
                    <p class="text-xs text-slate-700 font-semibold">{{ mensajeBloqueoPorEstado }}</p>
                  </div>
                  <div v-else-if="entrenamiento.esConvocatoria && esConvocada(entrenamiento) && !estaInscrita(entrenamiento.id)" class="p-3 bg-purple-50 rounded-lg border border-purple-200 flex items-start gap-2">
                    <CheckCircleIcon class="w-4 h-4 text-purple-600 mt-0.5 flex-shrink-0" />
                    <p class="text-xs text-purple-700 font-semibold">¡Has sido convocada! Confirma tu asistencia</p>
                  </div>
                  <div v-if="fechaPasada(entrenamiento)" class="p-3 bg-gray-100 rounded-lg border border-gray-300 flex items-start gap-2">
                    <ExclamationTriangleIcon class="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
                    <p class="text-xs text-gray-700 font-semibold">Este evento ya finalizó</p>
                  </div>
                </div>

                <div v-if="!entrenamiento.eventoInformativo" class="flex flex-col gap-2 mt-auto">
                  <div class="flex gap-2">
                    <button
                      v-if="estadoInscripcion[entrenamiento.id] === 'confirmada'"
                      @click="abrirModalBaja(entrenamiento)"
                      :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || fechaPasada(entrenamiento) || (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin)"
                      class="flex-1 px-3 py-2.5 rounded-lg font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-1 bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ArrowPathIcon class="w-4 h-4" />
                      Cambiar estado
                    </button>
                    <button
                      v-else-if="estadoInscripcion[entrenamiento.id] === 'baja'"
                      @click="handleInscribirse(entrenamiento)"
                      :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || inscripcionCerrada(entrenamiento) || (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin)"
                      class="flex-1 px-3 py-2.5 rounded-lg font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-1 bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ArrowPathIcon class="w-4 h-4" />
                      Cambiar estado
                    </button>
                    <button
                      v-else
                      @click="handleInscribirse(entrenamiento)"
                      :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || inscripcionCerrada(entrenamiento) || (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin)"
                      class="flex-1 px-3 py-2.5 rounded-lg font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-1 bg-green-500 text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <CheckIcon class="w-4 h-4" />
                      Confirmar
                    </button>
                    <button
                      v-if="!estaInscrita(entrenamiento.id) && estadoInscripcion[entrenamiento.id] !== 'baja'"
                      @click="abrirModalBaja(entrenamiento)"
                      :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || fechaPasada(entrenamiento) || (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin)"
                      class="flex-1 px-3 py-2.5 rounded-lg font-bold transition-all text-sm cursor-pointer flex items-center justify-center gap-1 bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <XMarkIcon class="w-4 h-4" />
                      Baja
                    </button>
                  </div>
                  <button
                    @click="verDetalles(entrenamiento)"
                    class="w-full px-3 py-2.5 border-2 border-primary text-primary rounded-lg font-bold hover:bg-primary hover:text-white transition-all text-sm cursor-pointer flex items-center justify-center gap-1"
                  >
                    <ClipboardDocumentListIcon class="w-4 h-4" />
                   Ver Detalles
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-center gap-3 md:hidden">
            <button
              type="button"
              aria-label="Evento anterior"
              @click="scrollEventos(-1)"
              class="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/90 text-gray-800 shadow-md transition hover:scale-[1.02] hover:bg-white"
            >
              <ChevronLeftIcon class="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Próximo evento"
              @click="scrollEventos(1)"
              class="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/90 text-gray-800 shadow-md transition hover:scale-[1.02] hover:bg-white"
            >
              <ChevronRightIcon class="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal de detalles -->
    <!-- Historial (visible solo para admin) -->
    <div v-if="esAdmin && historialEntrenamientos.length > 0" class="max-w-6xl mx-auto p-6 mt-8">
      <div class="bg-white rounded-2xl shadow-lg p-6 md:p-8 border border-gray-100">
        <div class="flex items-center justify-between mb-6 pb-6 border-b-2 border-gray-100">
          <div>
            <h2 class="text-2xl font-bold text-gray-900">Historial de Eventos</h2>
            <p class="text-sm text-gray-500 mt-1">Eventos finalizados - Solo para administradores</p>
          </div>
          <div class="bg-blue-100 text-blue-700 px-4 py-2 rounded-full font-bold">
            {{ historialEntrenamientos.length }} eventos
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="ent in historialEntrenamientos" :key="ent.id" class="bg-gray-50 rounded-xl p-5 border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all">
            <div class="flex justify-between items-start mb-3">
              <div class="flex-1">
                <h3 class="font-bold text-gray-900 line-clamp-2">{{ ent.nombre }}</h3>
                <div class="text-xs text-gray-500 mt-1 space-y-0.5">
                  <div>📅 {{ formatearFecha(ent.fecha) }}</div>
                  <div>⏰ {{ ent.hora }}</div>
                </div>
              </div>
              <span class="text-xs bg-gray-700 text-white rounded-full px-3 py-1 whitespace-nowrap font-bold ml-2">Finalizado</span>
            </div>
            <p class="text-xs text-gray-700 mb-4 line-clamp-2">{{ ent.descripcion }}</p>
            <button @click="verDetalles(ent)" class="w-full px-3 py-2.5 text-xs bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg cursor-pointer hover:shadow-md transition-all font-bold flex items-center justify-center gap-2">
              <PencilIcon class="w-4 h-4" />
              Editar Asistencia
            </button>
          </div>
        </div>
      </div>
    </div>
    </div>

    <!-- Sidebar fija de la jugadora (solo desktop) -->
    <aside class="hidden xl:sticky xl:top-20 xl:col-start-2 xl:block">
      <ResumenJugadoraEntrenamientos
        :jugadora="jugadoraData"
        :racha="rachaReciente"
        :cumpleanios-hoy="cumpleaniosHoy"
        :proximo-cumpleanios="proximoCumpleanios"
        :estadisticas="estadisticasJugadora"
        :cargando-estadisticas="cargandoEstadisticasJugadora || primeraCarga"
        :error-estadisticas="errorEstadisticasJugadora"
        :anio-estadisticas="anioEstadisticasSeleccionado"
        :anios-estadisticas="aniosEstadisticasDisponibles"
        @cambiar-anio-estadisticas="anioEstadisticasSeleccionado = $event"
        @reintentar-estadisticas="recargarEstadisticasJugadora"
        :porcentaje-asistencia="porcentajeAsistencia"
      />
    </aside>
    </div>
    <!-- Vista de detalles -->
    <Transition
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0 translate-x-full"
      enter-to-class="opacity-100 translate-x-0"
      leave-active-class="transition-all duration-300 ease-in"
      leave-from-class="opacity-100 translate-x-0"
      leave-to-class="opacity-0 translate-x-full"
    >
      <div v-if="entrenamientoSeleccionado" class="fixed inset-0 bg-white overscroll-none z-50 overflow-y-auto">
        <div class="min-h-screen pb-10">
          <!-- Header con gradiente -->
          <div class="bg-linear-to-r from-primary-dark to-primary text-white p-5 sm:p-6 shadow-lg border-b border-white/10">
            <div class="max-w-4xl mx-auto">
              <button
                @click="entrenamientoSeleccionadoId = null"
                class="mb-4 inline-flex items-center gap-2 text-white/90 hover:text-white transition-colors group bg-white/10 px-3 py-2 rounded-xl"
              >
                <svg class="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
                </svg>
                <span class="font-bold text-sm uppercase tracking-wide">Volver a la lista</span>
              </button>
              
              <div class="flex justify-between items-start gap-4">
                <div class="flex-1">
                  <h2 class="text-2xl font-bold mb-2">{{ entrenamientoSeleccionado.nombre }}</h2>
                  <div class="flex flex-wrap items-center gap-2 sm:gap-3 text-sm opacity-90">
                    <span class="flex items-center gap-1">
                      <CalendarIcon class="w-4 h-4" />
                      {{ formatearFecha(entrenamientoSeleccionado.fecha) }}
                    </span>
                    <span class="flex items-center gap-1">
                      <ClockIcon class="w-4 h-4" />
                      {{ entrenamientoSeleccionado.hora }}<template v-if="entrenamientoSeleccionado.horaFin"> - {{ entrenamientoSeleccionado.horaFin }}</template>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Contenido -->
          <div class="max-w-4xl mx-auto p-4 space-y-4 pb-6">
            <!-- Indicador de convocatoria -->
            <div v-if="entrenamientoSeleccionado.esConvocatoria" class="p-3 bg-purple-50 rounded-lg border-l-4 border-purple-500">
              <h3 class="font-bold text-purple-900 text-xs mb-1 flex items-center gap-1">
                <ClipboardDocumentListIcon class="w-4 h-4" />
                Partido con Convocatoria
              </h3>
              <p class="text-xs text-purple-700">
                Solo las jugadoras convocadas pueden confirmar su asistencia a este partido.
              </p>
            </div>

            <!-- Descripción -->
            <div class="bg-gray-50 rounded-lg p-3">
              <h3 class="font-bold text-gray-800 text-xs mb-1 flex items-center gap-1">
                <DocumentTextIcon class="w-4 h-4" />
                Descripción
              </h3>
              <p class="text-gray-700 text-xs leading-relaxed">{{ entrenamientoSeleccionado.descripcion }}</p>
            </div>

            <!-- Información del evento -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div class="bg-blue-50 rounded-lg p-3 border border-blue-200">
                <div class="flex items-start gap-2">
                  <MapPinIcon class="w-5 h-5 text-blue-600" />
                  <div>
                    <h3 class="font-bold text-blue-900 text-xs mb-0.5">Lugar</h3>
                    <p class="text-blue-800 text-xs">{{ entrenamientoSeleccionado.lugar }}</p>
                    <button
                      v-if="obtenerMapaUrl(entrenamientoSeleccionado)"
                      type="button"
                      @click="abrirMapa(entrenamientoSeleccionado)"
                      class="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:text-blue-900"
                    >
                      <MapPinIcon class="w-3.5 h-3.5" />
                      Ver en Google Maps
                    </button>
                  </div>
                </div>
              </div>
              <div class="bg-green-50 rounded-lg p-3 border border-green-200">
                <div class="flex items-start gap-2">
                  <UserGroupIcon class="w-5 h-5 text-green-600" />
                  <div>
                    <h3 class="font-bold text-green-900 text-xs mb-0.5">Equipo</h3>
                    <p class="text-green-800 text-xs capitalize">{{ entrenamientoSeleccionado.equipo }}</p>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="obtenerMapaEmbedUrl(entrenamientoSeleccionado)" class="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div class="px-3 py-2 border-b border-gray-100 bg-gray-50 flex items-center justify-between gap-2">
                <p class="text-[11px] font-black uppercase tracking-wide text-gray-700">Mapa de la cancha</p>
                <button
                  type="button"
                  @click="abrirMapa(entrenamientoSeleccionado)"
                  class="text-[11px] font-bold text-primary-dark hover:text-primary"
                >
                  Abrir mapa
                </button>
              </div>
              <div class="relative">
                <div v-if="mapaCargando" class="absolute inset-0 z-10 bg-white/90 flex flex-col items-center justify-center gap-2">
                  <div class="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <p class="text-[11px] font-bold text-gray-600">Cargando mapa...</p>
                </div>
              <iframe
                :src="obtenerMapaEmbedUrl(entrenamientoSeleccionado)"
                @load="mapaCargando = false"
                class="w-full h-56 border-0"
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
                title="Mapa del evento"
              ></iframe>
              </div>
            </div>

            <!-- Lista de Jugadoras Convocadas (si es convocatoria) -->
     

            <!-- CONVOCATORIA - Estilo App Deportiva -->
            <div class="bg-linear-to-b from-gray-50 to-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
              <!-- Stats Bar -->
              <div class="px-4 py-3 bg-white border-b border-gray-100">
                <h3 class="text-gray-900 font-black text-xs uppercase tracking-wider mb-2">Lista de Convocatoria</h3>
                <div class="grid grid-cols-3 gap-2">
                  <div class="bg-green-50 rounded-lg px-2 py-1.5 text-center border border-green-100">
                    <div class="text-green-600 font-black text-lg">{{ inscritasOrganizadas.confirmadas.length }}</div>
                    <div class="text-green-700 text-[9px] font-bold uppercase truncate">Confirmadas</div>
                  </div>
                  <div class="bg-red-50 rounded-lg px-2 py-1.5 text-center border border-red-100">
                    <div class="text-red-600 font-black text-lg">{{ inscritasOrganizadas.bajas.length }}</div>
                    <div class="text-red-700 text-[9px] font-bold uppercase">Ausentes</div>
                  </div>
                  <div class="bg-yellow-50 rounded-lg px-2 py-1.5 text-center border border-yellow-100">
                    <div class="text-yellow-600 font-black text-lg">{{ inscritasOrganizadas.pendientes.length }}</div>
                    <div class="text-yellow-700 text-[9px] font-bold uppercase">Pendientes</div>
                  </div>
                </div>
                <div
                  v-if="inscritasExcluidas.length > 0"
                  class="mt-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-sky-700 text-center"
                >
                  {{ inscritasExcluidas.length }} jugadora{{ inscritasExcluidas.length === 1 ? '' : 's' }} fuera del calculo de asistencia
                </div>
              </div>

              <!-- Tabs -->
              <div class="grid grid-cols-3 bg-gray-100 border-b border-gray-200">
                <button
                  @click="tabActivo = 'confirmadas'"
                  :class="[
                    'w-full py-2 px-1.5 sm:px-3 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide transition-all relative cursor-pointer',
                    tabActivo === 'confirmadas'
                      ? 'text-green-700 bg-white'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  ]"
                >
                  <span class="flex items-center justify-center gap-1 min-w-0">
                    <span>✓</span>
                    <span class="hidden sm:inline truncate">Confirmadas</span>
                    <span class="sm:hidden">Conf.</span>
                    <span class="ml-1 bg-green-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[9px] shrink-0">{{ inscritasOrganizadas.confirmadas.length }}</span>
                  </span>
                  <div v-if="tabActivo === 'confirmadas'" class="absolute bottom-0 left-0 right-0 h-0.5 bg-green-500"></div>
                </button>
                <button
                  @click="tabActivo = 'bajas'"
                  :class="[
                    'w-full py-2 px-1.5 sm:px-3 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide transition-all relative cursor-pointer',
                    tabActivo === 'bajas'
                      ? 'text-red-700 bg-white'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  ]"
                >
                  <span class="flex items-center justify-center gap-1 min-w-0">
                    <span>✕</span>
                    <span class="hidden sm:inline">Ausentes</span>
                    <span class="sm:hidden">Aus.</span>
                    <span class="ml-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[9px] shrink-0">{{ inscritasOrganizadas.bajas.length }}</span>
                  </span>
                  <div v-if="tabActivo === 'bajas'" class="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500"></div>
                </button>
                <button
                  @click="tabActivo = 'pendientes'"
                  :class="[
                    'w-full py-2 px-1.5 sm:px-3 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide transition-all relative cursor-pointer',
                    tabActivo === 'pendientes'
                      ? 'text-yellow-700 bg-white'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  ]"
                >
                  <span class="flex items-center justify-center gap-1 min-w-0">
                    <span>⏳</span>
                    <span class="hidden sm:inline">Pendientes</span>
                    <span class="sm:hidden">Pend.</span>
                    <span class="ml-1 bg-yellow-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[9px] shrink-0">{{ inscritasOrganizadas.pendientes.length }}</span>
                  </span>
                  <div v-if="tabActivo === 'pendientes'" class="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-500"></div>
                </button>
              </div>

              <!-- Player List -->
              <div class="p-3">
                <!-- Loader mientras cargan inscripciones -->
                <div v-if="cargandoInscripciones[entrenamientoSeleccionado.id] !== false" class="flex flex-col items-center justify-center py-12">
                  <div class="relative">
                    <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                    <div class="animate-ping absolute inset-0 rounded-full h-12 w-12 border-b-2 border-primary opacity-20"></div>
                  </div>
                  <p class="text-gray-500 mt-4 text-sm font-medium">Cargando lista de jugadoras...</p>
                </div>

                <!-- Listas de jugadoras -->
                <div v-else>
                <!-- Confirmadas -->
                <div v-show="tabActivo === 'confirmadas'" class="space-y-1.5">
                  <div v-if="inscritasOrganizadas.confirmadas.length === 0" class="text-center py-8 text-gray-400">
                    <div class="text-3xl mb-2">⚽</div>
                    <p class="text-xs font-medium">Aún no hay confirmaciones</p>
                  </div>
                  <div
                    v-for="(inscrita, index) in inscritasOrganizadas.confirmadas"
                    :key="inscrita.id"
                    class="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-green-100 hover:border-green-300 hover:shadow-md transition-all group"
                  >
                    <div class="flex items-center gap-2 flex-1">
                      <div class="w-8 h-8 bg-linear-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center text-white font-black text-xs shadow-md">
                        {{ obtenerIniciales(inscrita.jugadoraNombre) }}
                      </div>
                      <div class="flex-1">
                        <div class="text-xs font-bold text-gray-900">{{ inscrita.jugadoraNombre }}</div>
                        <div class="text-[9px] text-gray-500 font-medium">Confirmó: {{ formatearFechaInscripcion(inscrita.updatedAt || inscrita.createdAt) }}</div>
                      </div>
                    </div>
                    <div v-if="esAdmin" class="flex items-center gap-1">
                      <button
                        @click="cambiarEstadoJugadora(inscrita.id, 'baja')"
                        class="px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded text-[9px] font-bold transition-colors cursor-pointer"
                        title="Marcar como baja"
                      >
                        Baja
                      </button>
                      <button
                        @click="cambiarEstadoJugadora(inscrita.id, 'pendiente')"
                        class="px-2 py-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 rounded text-[9px] font-bold transition-colors cursor-pointer"
                        title="Marcar como pendiente"
                      >
                        Pendiente
                      </button>
                    </div>
                    <div v-else class="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                      <span class="text-green-600 font-bold text-sm">✓</span>
                    </div>
                  </div>
                </div>

                <!-- Bajas -->
                <div v-show="tabActivo === 'bajas'" class="space-y-1.5">
                  <div v-if="inscritasOrganizadas.bajas.length === 0" class="text-center py-8 text-gray-400">
                    <div class="text-3xl mb-2">🎉</div>
                    <p class="text-xs font-medium">No hay ausencias</p>
                  </div>
                  <div
                    v-for="(inscrita, index) in inscritasOrganizadas.bajas"
                    :key="inscrita.id"
                    class="bg-white rounded-lg border border-red-100 hover:border-red-300 hover:shadow-md transition-all"
                  >
                    <div class="flex items-center gap-3 p-2.5">
                      <div class="flex items-center gap-2 flex-1">
                        <div class="w-8 h-8 bg-linear-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center text-white font-black text-xs shadow-md">
                          {{ obtenerIniciales(inscrita.jugadoraNombre) }}
                        </div>
                        <div class="flex-1">
                          <div class="text-xs font-bold text-gray-900">{{ inscrita.jugadoraNombre }}</div>
                          <div class="text-[9px] text-gray-500 font-medium">No asistirá</div>
                        </div>
                      </div>
                      <div class="flex items-center gap-1">
                        <div v-if="inscrita.motivoBaja" class="px-2 py-0.5 bg-blue-100 rounded-full">
                          <span class="text-blue-600 text-[9px] font-bold">💬 Motivo</span>
                        </div>
                        <div v-if="esAdmin" class="flex items-center gap-1 ml-1">
                          <button
                            @click="cambiarEstadoJugadora(inscrita.id, 'confirmada')"
                            class="px-2 py-1 bg-green-100 hover:bg-green-200 text-green-700 rounded text-[9px] font-bold transition-colors cursor-pointer"
                            title="Marcar como confirmada"
                          >
                            Confirmar
                          </button>
                          <button
                            @click="cambiarEstadoJugadora(inscrita.id, 'pendiente')"
                            class="px-2 py-1 bg-yellow-100 hover:bg-yellow-200 text-yellow-700 rounded text-[9px] font-bold transition-colors cursor-pointer"
                            title="Marcar como pendiente"
                          >
                            Pendiente
                          </button>
                        </div>
                        <div v-else class="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center">
                          <span class="text-red-600 font-bold text-sm">✕</span>
                        </div>
                      </div>
                    </div>
                    <div v-if="inscrita.motivoBaja" class="px-2.5 pb-2.5">
                      <div class="bg-gray-50 border-l-2 border-blue-500 p-2 rounded text-[10px] text-gray-700 italic">
                        💬 "{{ inscrita.motivoBaja }}"
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Pendientes -->
                <div v-show="tabActivo === 'pendientes'" class="space-y-1.5">
                  <div v-if="inscritasOrganizadas.pendientes.length === 0" class="text-center py-8 text-gray-400">
                    <div class="text-3xl mb-2">✅</div>
                    <p class="text-xs font-medium">Todas respondieron</p>
                  </div>
                  <div
                    v-for="(inscrita, index) in inscritasOrganizadas.pendientes"
                    :key="inscrita.id"
                    class="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-yellow-100 hover:border-yellow-300 hover:shadow-md transition-all group"
                  >
                    <div class="flex items-center gap-2 flex-1">
                      <div class="w-8 h-8 bg-linear-to-br from-yellow-500 to-yellow-600 rounded-full flex items-center justify-center text-white font-black text-xs shadow-md">
                        {{ obtenerIniciales(inscrita.jugadoraNombre) }}
                      </div>
                      <div class="flex-1">
                        <div class="text-xs font-bold text-gray-900">{{ inscrita.jugadoraNombre }}</div>
                        <div class="text-[9px] text-gray-500 font-medium">Esperando respuesta...</div>
                      </div>
                    </div>
                    <div v-if="esAdmin" class="flex items-center gap-1">
                      <button
                        @click="cambiarEstadoJugadora(inscrita.id, 'confirmada')"
                        class="px-2 py-1 bg-green-100 hover:bg-green-200 text-green-700 rounded text-[9px] font-bold transition-colors cursor-pointer"
                        title="Marcar como confirmada"
                      >
                        Confirmar
                      </button>
                      <button
                        @click="cambiarEstadoJugadora(inscrita.id, 'baja')"
                        class="px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded text-[9px] font-bold transition-colors cursor-pointer"
                        title="Marcar como baja"
                      >
                        Baja
                      </button>
                    </div>
                    <div v-else class="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                      <span class="text-yellow-600 font-bold text-sm">⏳</span>
                    </div>
                  </div>
                </div>

                <div v-if="inscritasExcluidas.length > 0" class="mt-4 rounded-xl border border-sky-200 bg-sky-50/80 p-3">
                  <div class="flex items-center justify-between gap-3 mb-3">
                    <div>
                      <p class="text-[11px] text-sky-700">Ausencias definidas</p>
                    </div>
                    <span class="rounded-full bg-sky-600 px-2.5 py-1 text-[10px] font-black text-white">
                      {{ inscritasExcluidas.length }}
                    </span>
                  </div>
                  <div class="space-y-2">
                    <div
                      v-for="inscrita in inscritasExcluidas"
                      :key="`excluida-${inscrita.id}`"
                      class="flex items-center gap-3 rounded-lg border border-sky-100 bg-white px-3 py-2"
                    >
                      <div class="w-8 h-8 rounded-full bg-linear-to-br from-sky-500 to-cyan-600 flex items-center justify-center text-white font-black text-xs shadow-sm">
                        {{ obtenerIniciales(inscrita.jugadoraNombre) }}
                      </div>
                      <div class="flex-1 min-w-0">
                        <p class="text-xs font-bold text-gray-900">{{ inscrita.jugadoraNombre }}</p>
                        <p class="text-[10px] text-gray-500">
                          {{ obtenerEtiquetaEstadoLista(inscrita.estadoLista) }}. Estado actual: {{ obtenerEstadoSaludExclusion(inscrita.estadoSalud) }}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Acciones del evento -->
          <div class="max-w-4xl mx-auto px-4 pb-6">
            <div class="bg-white rounded-2xl p-4 border border-gray-200 shadow-lg">
          <div v-if="mvpPendienteSeleccionado" class="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p class="text-sm text-blue-800 font-semibold flex items-center gap-2">
              <TrophyIcon class="w-4 h-4" />
              <span>Votación MVP disponible desde: {{ mvpDisponibleDesdeTextoSeleccionado }}</span>
            </p>
          </div>

          <div v-if="mvpDisponibleSeleccionado" class="mb-4 bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div class="flex items-center justify-between mb-2">
              <p class="text-sm font-bold text-gray-800">Votación MVP Post-Partido</p>
              <p class="text-xs text-gray-600">Total votos: <span class="font-black text-primary-dark">{{ totalVotosMvpSeleccionado }}</span></p>
            </div>

            <div v-if="mvpGanadoraSeleccionado" class="mb-3 p-3 rounded-2xl bg-linear-to-r from-yellow-50 via-amber-50 to-orange-100 border-2 border-yellow-300 shadow-lg relative overflow-hidden">
              <SparklesIcon class="absolute -top-3 -right-3 w-10 h-10 text-yellow-500 opacity-20 animate-pulse" />
              <TrophyIcon class="absolute -bottom-3 -left-2 w-8 h-8 text-yellow-600 opacity-20 animate-bounce" />

              <div class="flex items-center gap-3 relative z-10">
                <div class="relative shrink-0">
                  <img
                    v-if="mvpGanadoraFotoSeleccionado"
                    :src="mvpGanadoraFotoSeleccionado"
                    :alt="mvpGanadoraSeleccionado.nombre"
                    class="w-14 h-14 rounded-full object-cover border-2 border-yellow-400 shadow"
                  />
                  <div
                    v-else
                    class="w-14 h-14 rounded-full bg-linear-to-br from-primary-dark to-primary text-white border-2 border-yellow-400 shadow flex items-center justify-center font-black"
                  >
                    {{ obtenerIniciales(mvpGanadoraSeleccionado.nombre) }}
                  </div>
                  <div class="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-yellow-400 text-yellow-900 flex items-center justify-center shadow animate-pulse">
                    <TrophyIcon class="w-4 h-4" />
                  </div>
                </div>

                <div class="min-w-0 flex-1">
                  <p class="text-[11px] font-black uppercase tracking-wider text-yellow-700 flex items-center gap-1">
                    <TrophyIcon class="w-3.5 h-3.5" />
                    <span>Jugadora del partido</span>
                  </p>
                  <p class="text-base font-black text-yellow-900 truncate">{{ mvpGanadoraSeleccionado.nombre }}</p>
                  <div class="flex items-center gap-2 mt-0.5">
                    <p class="text-xs font-semibold text-yellow-800">{{ mvpGanadoraSeleccionado.votos }} {{ mvpGanadoraSeleccionado.votos === 1 ? 'voto' : 'votos' }}</p>
                    <span v-if="mvpGanadoraFotoCargando" class="text-[10px] bg-white/70 text-yellow-900 px-2 py-0.5 rounded-full font-bold">cargando foto...</span>
                  </div>
                </div>
              </div>
            </div>

            <p v-if="mvpCerradaSeleccionado" class="mb-2 text-xs font-bold text-gray-700 bg-gray-200 border border-gray-300 rounded px-2 py-1 flex items-center gap-1.5">
              <LockClosedIcon class="w-3.5 h-3.5" />
              <span>Votación finalizada</span>
            </p>

            <div v-if="rankingMvpVisibleSeleccionado.length > 0" class="mb-2 p-2 bg-primary/10 border border-primary/20 rounded">
              <p class="text-[11px] font-black text-primary-dark uppercase tracking-wide mb-1">{{ mvpCerradaSeleccionado ? 'Top 3 MVP' : 'Ranking MVP' }}</p>
              <div class="space-y-1">
                <div v-for="(item, index) in rankingMvpVisibleSeleccionado" :key="`mvp-top-${entrenamientoSeleccionado.id}-${item.nombre}`" class="flex items-center justify-between text-xs text-primary-dark">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black shrink-0">{{ index + 1 }}</span>
                    <span class="font-bold truncate">{{ item.nombre }}</span>
                  </div>
                  <span class="font-black">{{ item.votos }} {{ item.votos === 1 ? 'voto' : 'votos' }}</span>
                </div>
              </div>
            </div>

            <div v-if="!mvpYaVotadoSeleccionado && candidatasMvpSeleccionado.length > 0" class="space-y-2">
              <p class="text-[11px] font-black text-gray-500 uppercase tracking-wide">Elige a la MVP</p>
              <button
                v-for="nombre in candidatasMvpSeleccionado"
                :key="`mvp-detalle-${entrenamientoSeleccionado.id}-${nombre}`"
                @click="votarMvpSeleccionado(nombre)"
                :disabled="!puedeVotarMvpSeleccionado || mvpVoteLoading"
                :class="[
                  'w-full px-3 py-2.5 rounded-xl text-sm border transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between gap-3',
                  mvpVotoSeleccionado === nombre
                    ? 'bg-primary text-white border-primary-dark shadow'
                    : 'bg-white text-gray-800 border-gray-200 hover:bg-gray-50'
                ]"
              >
                <span class="flex items-center gap-2 min-w-0">
                  <span :class="[
                    'w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black shrink-0',
                    mvpVotoSeleccionado === nombre ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary-dark'
                  ]">
                    {{ obtenerIniciales(nombre) }}
                  </span>
                  <span class="font-bold truncate text-left">{{ nombre }}</span>
                </span>
                <span v-if="mvpVotoSeleccionado === nombre" class="text-[11px] font-black uppercase tracking-wide">Tu voto</span>
              </button>
            </div>

            <p v-if="mvpVotoSeleccionado" class="text-xs text-gray-600 mt-2">
              Tu voto: <span class="font-black text-primary-dark">{{ mvpVotoSeleccionado }}</span>
            </p>

            <p v-if="mvpYaVotadoSeleccionado" class="text-xs text-amber-700 mt-2 font-bold">
              Ya registraste tu voto MVP en este partido. No se puede modificar.
            </p>

            <p v-if="!puedeVotarMvpSeleccionado && !mvpCerradaSeleccionado" class="text-xs text-gray-500 mt-2">
              Todas las jugadoras del plantel pueden votar, pero solo por jugadoras inscritas en el evento.
            </p>
          </div>

          <!-- Mensaje si la fecha pasó -->
          <div v-if="fechaPasada(entrenamientoSeleccionado)" class="mb-4 p-3 bg-gray-100 border border-gray-300 rounded-lg">
            <p class="text-sm text-gray-700 font-semibold">
              ⚠️ Este evento ya finalizó. No se pueden realizar cambios en la inscripción.
            </p>
          </div>

          <!-- Estado actual (cuando ya respondió) -->
          <div v-if="estadoInscripcion[entrenamientoSeleccionado.id] === 'confirmada' || estadoInscripcion[entrenamientoSeleccionado.id] === 'baja'" class="mb-4">
            <p class="text-sm text-gray-600 font-semibold mb-2">Tu respuesta actual:</p>
            <div :class="[
              'p-2 rounded-lg border-2 flex items-center gap-3',
              estadoInscripcion[entrenamientoSeleccionado.id] === 'confirmada' 
                ? 'bg-green-50 border-green-500' 
                : 'bg-red-50 border-red-500'
            ]">
              <span :class="[
                'text-3xl',
                estadoInscripcion[entrenamientoSeleccionado.id] === 'confirmada' ? 'text-green-600' : 'text-red-600'
              ]">
                {{ estadoInscripcion[entrenamientoSeleccionado.id] === 'confirmada' ? '✓' : '✕' }}
              </span>
              <div>
                <p :class="[
                  'font-bold',
                  estadoInscripcion[entrenamientoSeleccionado.id] === 'confirmada' ? 'text-green-800' : 'text-red-800'
                ]">
                  {{ estadoInscripcion[entrenamientoSeleccionado.id] === 'confirmada' ? 'Asistencia Confirmada' : 'Te diste de Baja' }}
                </p>
                <p class="text-xs text-gray-600 mt-1">
                  Puedes cambiar tu respuesta hasta que termine el evento
                </p>
              </div>
            </div>
          </div>
          
          <div class="flex flex-col gap-2">
            <div v-if="mensajeDetalle" :class="[
              'mb-2 px-3 py-2 rounded-lg border text-sm font-semibold',
              tipoMensajeDetalle === 'success'
                ? 'bg-green-50 border-green-300 text-green-700'
                : 'bg-red-50 border-red-300 text-red-700'
            ]">
              {{ mensajeDetalle }}
            </div>
            <div v-if="jugadoraRestringidaPorEstado" class="mb-2 rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">
              {{ mensajeBloqueoPorEstado }}
            </div>
            <!-- Si ya confirmó - botón para cambiar a baja -->
            <button
              v-if="estadoInscripcion[entrenamientoSeleccionado.id] === 'confirmada'"
              @click="abrirModalBaja(entrenamientoSeleccionado)"
              :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || fechaPasada(entrenamientoSeleccionado) || (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin)"
              :class="[
                'w-full px-4 py-3 rounded-lg font-bold transition-colors cursor-pointer',
                jugadoraRestringidaPorEstado || fechaPasada(entrenamientoSeleccionado) || (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin)
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50'
              ]"
            >
              {{ jugadoraRestringidaPorEstado ? '⛔ No disponible' : fechaPasada(entrenamientoSeleccionado) ? '⚠️ Fecha pasada' : (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin) ? '⛔ No convocada' : '🔄 Cambiar mi respuesta a Baja' }}
            </button>
            <!-- Si ya se dio de baja - botón para cambiar a confirmada -->
            <button
              v-else-if="estadoInscripcion[entrenamientoSeleccionado.id] === 'baja'"
              @click="handleInscribirse(entrenamientoSeleccionado)"
              :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || inscripcionCerrada(entrenamientoSeleccionado) || (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin)"
              :class="[
                'w-full px-4 py-3 rounded-lg font-bold transition-colors cursor-pointer',
                jugadoraRestringidaPorEstado || inscripcionCerrada(entrenamientoSeleccionado) || (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin)
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50'
              ]"
            >
              {{ jugadoraRestringidaPorEstado ? '⛔ No disponible' : fechaPasada(entrenamientoSeleccionado) ? '⚠️ Fecha pasada' : (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin) ? '⛔ No convocada' : '🔄 Cambiar mi respuesta a Confirmada' }}
            </button>
            <!-- Si no ha respondido - botones de acción -->
            <template v-else>
              <button
                @click="handleInscribirse(entrenamientoSeleccionado)"
                :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || inscripcionCerrada(entrenamientoSeleccionado) || (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin)"
                :class="[
                  'w-full px-4 py-3 rounded-lg font-bold transition-colors cursor-pointer',
                  jugadoraRestringidaPorEstado || inscripcionCerrada(entrenamientoSeleccionado) || (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin)
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-green-500 text-white hover:bg-green-600 disabled:opacity-50'
                ]"
              >
                {{ jugadoraRestringidaPorEstado ? '⛔ No disponible' : fechaPasada(entrenamientoSeleccionado) ? '⚠️ Fecha pasada' : (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin) ? '⛔ No convocada' : '✓ Confirmar mi Asistencia' }}
              </button>
              <button
                @click="abrirModalBaja(entrenamientoSeleccionado)"
                :disabled="isLoadingAccion || jugadoraRestringidaPorEstado || fechaPasada(entrenamientoSeleccionado) || (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin)"
                :class="[
                  'w-full px-4 py-3 rounded-lg font-bold transition-colors cursor-pointer',
                  jugadoraRestringidaPorEstado || fechaPasada(entrenamientoSeleccionado) || (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin)
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-red-500 text-white hover:bg-red-600 disabled:opacity-50'
                ]"
              >
                {{ jugadoraRestringidaPorEstado ? '⛔ No disponible' : fechaPasada(entrenamientoSeleccionado) ? '⚠️ Fecha pasada' : (entrenamientoSeleccionado.esConvocatoria && !esConvocada(entrenamientoSeleccionado) && !esAdmin) ? '⛔ No convocada' : '✕ Darme de Baja' }}
              </button>
            </template>
          </div>
          </div>
            </div>
        </div>
      </div>
    </Transition>

    <!-- Modal de motivo de baja -->
    <div v-if="mostrarModalBaja" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg max-w-md w-full">
        <div class="p-6 border-b border-gray-200">
          <h2 class="text-2xl font-bold text-gray-900">Dar de Baja</h2>
          <p class="text-sm text-gray-600 mt-1">Por favor indica el motivo de tu ausencia</p>
        </div>

        <div class="p-6">
          <label class="block text-sm font-bold text-gray-700 mb-2">Motivo (opcional):</label>
          <textarea
            v-model="motivoBaja"
            placeholder="Ej: Tengo un examen, Estoy enferma, Compromiso familiar..."
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            rows="4"
            maxlength="200"
          ></textarea>
          <p class="text-xs text-gray-500 mt-1">{{ motivoBaja.length }}/200 caracteres</p>
        </div>

        <div class="p-6 bg-gray-50 border-t border-gray-200 flex gap-3">
          <button
            @click="cerrarModalBaja"
            class="flex-1 px-4 py-2 border border-gray-300 rounded-lg font-bold hover:bg-gray-100 transition-colors cursor-pointer"
            :disabled="isLoadingAccion"
          >
            Cancelar
          </button>
          <button
            @click="confirmarBaja"
            class="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg font-bold hover:bg-red-600 transition-colors disabled:opacity-50 cursor-pointer"
            :disabled="isLoadingAccion"
          >
            {{ isLoadingAccion ? 'Procesando...' : 'Confirmar Baja' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Toast de confirmación -->
    <div v-if="toastMensaje" :class="[
      'fixed bottom-6 right-6 px-6 py-3 rounded-lg text-white font-bold transition-opacity',
      toastTipo === 'success' ? 'bg-green-500' : 'bg-red-500'
    ]">
      {{ toastMensaje }}
    </div>

    <!-- Modal de Feedback del DT -->
    <div v-if="mostrarModalFeedback && feedbackSeleccionado" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
        <!-- Header - Tema Verde (Fútbol) -->
        <div class="bg-linear-to-r from-green-600 to-emerald-600 text-white p-6 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <BellIcon class="w-5 h-5" />
            </div>
            <h2 class="text-lg font-bold">Mensaje del DT</h2>
          </div>
          <button
            @click="cerrarModalFeedback"
            class="hover:bg-white/20 p-2 rounded-lg transition-colors cursor-pointer"
          >
            <CloseIcon class="w-5 h-5" />
          </button>
        </div>

        <!-- Contenido -->
        <div class="p-6 space-y-5">
          <!-- Tipo de feedback -->
          <div class="bg-green-50 rounded-xl p-4 border border-green-200">
            <p class="text-xs font-bold text-green-600 uppercase tracking-wide">Tipo</p>
            <p class="text-base font-bold text-gray-900 mt-2 capitalize">{{ feedbackSeleccionado.tipo }}</p>
          </div>

          <!-- Mensaje -->
          <div>
            <p class="text-xs font-bold text-gray-600 uppercase tracking-wide mb-2">Mensaje</p>
            <p class="text-sm text-gray-800 leading-relaxed bg-gray-50 rounded-lg p-4">{{ feedbackSeleccionado.mensaje }}</p>
          </div>

          <!-- Fecha -->
          <div class="text-xs text-gray-500 flex items-center gap-2">
            <span>📅</span>
            {{ new Date(feedbackSeleccionado.createdAt?.seconds ? feedbackSeleccionado.createdAt.seconds * 1000 : feedbackSeleccionado.createdAt).toLocaleString('es-ES') }}
          </div>

          <!-- Reacción actual (si existe) -->
          <div v-if="feedbackSeleccionado.reaccion" class="p-4 bg-green-100 rounded-xl border-2 border-green-300">
            <p class="text-xs font-bold text-green-700 uppercase">✓ Confirmado</p>
            <p class="text-base font-bold mt-2 text-green-700">Visto y confirmado</p>
          </div>
        </div>

        <!-- Reacciones (solo si no ha reaccionado) -->
        <div v-if="!feedbackSeleccionado.reaccion" class="px-6 pb-6 space-y-3">
          <p class="text-xs font-bold text-gray-700 uppercase tracking-wide">¿Lo viste?</p>
          <button
            @click="reaccionarFeedback('confirmado')"
            :disabled="isReaccionandoFeedback"
            class="w-full p-4 bg-linear-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white rounded-xl font-bold text-sm transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
          >
            <CheckCircleIcon class="w-5 h-5" />
            <span>Sí, lo confirmé</span>
          </button>
        </div>

        <!-- Botón cerrar (cuando ya respondió) -->
        <div v-else class="px-6 pb-6">
          <button
            @click="cerrarModalFeedback"
            class="w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  </div>

  
     <div class="max-w-6xl mx-auto px-6 mt-3">
      <div class="rounded-[28px] border border-white/10 bg-white/6 backdrop-blur-md p-4 sm:p-6 shadow-[0_18px_50px_rgba(0,0,0,0.28)] overflow-hidden relative">
        <div class="absolute inset-y-0 right-0 w-40 bg-linear-to-l from-cyan-300/10 to-transparent"></div>
        <div class="relative flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
          <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white/95 p-1 shadow-lg shrink-0 flex items-center justify-center overflow-hidden">
            <img :src="kinesioLogo" alt="Kinesiosport" class="w-full h-full object-contain scale-175" />
          </div>
          <div class="flex-1 text-center sm:text-left">
            <p class="inline-flex items-center rounded-full border border-cyan-200/20 bg-cyan-300/8 px-3 py-1 text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] text-cyan-100/85">Convenio Kinesiologia</p>
            <p class="text-white text-xl sm:text-2xl leading-none mt-3 tracking-widest" style="font-family: 'Gobold High', sans-serif;">Kinesiosport</p>
            <p class="text-white/88 text-sm sm:text-base font-semibold leading-snug mt-2">Recuerda que tenemos convenio con su centro especializado en recuperacion deportiva.</p>
            <p class="text-cyan-100/70 text-sm sm:text-[15px] mt-1.5">Precio especial por las 10 sesiones para jugadoras Vks</p >
          </div>
          <a
            href="https://www.instagram.com/kinesiosportchile/"
            target="_blank"
            rel="noopener noreferrer"
            class="shrink-0 inline-flex items-center justify-center rounded-full border border-cyan-200/20 bg-white text-slate-900 px-5 py-3 font-bold text-sm hover:bg-cyan-50 transition-colors shadow-lg"
          >
            Ir a Instagram
          </a>
        </div>
      </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { 
  CakeIcon,
  SparklesIcon,
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  ClipboardDocumentListIcon,
  DocumentTextIcon,
  UserGroupIcon,
  CheckIcon,
  XMarkIcon,
  TrophyIcon,
  ChatBubbleLeftIcon,
  CheckCircleIcon,
  PencilIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  NoSymbolIcon,
  LockClosedIcon,
  ShoppingBagIcon,
  ArrowTopRightOnSquareIcon,
  AcademicCapIcon,
  ArrowTrendingUpIcon,
  FireIcon,
  PercentBadgeIcon,
  CalculatorIcon,
  BellIcon,
  ExclamationCircleIcon,
  QuestionMarkCircleIcon,
  ChevronRightIcon,
  HomeIcon,
  XMarkIcon as CloseIcon,
  ChevronLeftIcon
} from '@heroicons/vue/24/outline';
import { logoutJugadora, jugadoraAuthUser, jugadoraData, actualizarCategoriaSeleccionadaJugadora, obtenerEquiposJugadoraDesdeDatos, fetchJugadorasRegistradasPorEquipo } from '../firebase/jugadorasAuth';
import { userRole } from '../firebase/auth';
import { fetchEntrenamientosPorEquipo, entrenamientos, isLoadingEntrenamientos, escucharEntrenamientosPorEquipo, votarMvpEntrenamiento } from '../firebase/entrenamientos';
import { 
  inscribirseEntrenamiento, 
  desuscribirseEntrenamiento, 
  fetchInscripcionesEntrenamiento,
  estaInscrita as checkInscrita,
  escucharEstadosInscripcionJugadora,
  escucharInscripcionesEntrenamiento,
  cambiarEstadoInscripcion,
  isLoadingInscripciones,
  errorInscripciones
} from '../firebase/inscripciones';
import { escucharFeedbackJugadora, marcarFeedbackComoLeido, agregarReaccionFeedback } from '../firebase/feedback';
import { enviarSugerenciaClub as enviarSugerenciaClubFirebase, escucharMuroMensajesClub, alternarLikeSugerenciaClub } from '../firebase/sugerenciasClub';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { obtenerEventosEspeciales } from '../firebase/eventosEspeciales';
import { obtenerEventosClub, obtenerProximaFechaEventoClub } from '../firebase/eventosClub';
import {
  obtenerAnioEstadisticaDesdeFecha,
  obtenerTotalesEstadisticasJugadora,
  sincronizarEstadisticasEquipo
} from '../firebase/estadisticas';
import InfoUltimaActualizacion from '../components/InfoUltimaActualizacion.vue';
import CuestionarioBienestar from '../components/CuestionarioBienestar.vue';
import EncuestaJugadoraVK from '../components/EncuestaJugadoraVK.vue';
import EncuestasEntrenamiento from '../components/EncuestasEntrenamiento.vue';
import EntrenamientosHeader from '../components/EntrenamientosHeader.vue';
import FeedbackPendientes from '../components/FeedbackPendientes.vue';
import ResumenJugadoraEntrenamientos from '../components/ResumenJugadoraEntrenamientos.vue';
import SelectorEquipoEntrenamientos from '../components/SelectorEquipoEntrenamientos.vue';
import SugerenciaClubForm from '../components/SugerenciaClubForm.vue';
import kinesioLogo from '../assets/sponsors/kinesio.png';
import { jugadoraCuentaParaAsistencia, jugadoraExcluidaDeAsistencia, jugadoraPuedeAsistirEntrenamiento, particionarInscripcionesPorAsistencia } from '../utils/disponibilidadEntrenamientos';

const router = useRouter();
const route = useRoute();
const eventosCarrusel = ref(null);

const scrollEventos = (direccion) => {
  if (!eventosCarrusel.value) return;

  const ancho = eventosCarrusel.value.clientWidth * 0.9;
  eventosCarrusel.value.scrollBy({
    left: direccion * ancho,
    behavior: 'smooth'
  });
};

const normalizarEquipo = (equipo) => {
  if (!equipo) return '';
  const valor = equipo.toString().trim().toLowerCase();
  // Retornar 'serieC' consistente con el resto del código
  if (valor === 'seriec' || valor === 'serieC') return 'serieC';
  if (valor === 'ascenso' || valor === 'escuela' || valor === 'ambos') return valor;
  return '';
};

const obtenerEquiposDisponibles = (jugadora = jugadoraData.value) => {
  return obtenerEquiposJugadoraDesdeDatos(jugadora);
};

const obtenerEquipoSeleccionadoPermitido = (jugadora = jugadoraData.value, equipoActual = '') => {
  const equiposPermitidos = obtenerEquiposDisponibles(jugadora);
  if (equiposPermitidos.length === 0) {
    return normalizarEquipo(equipoActual) || 'ascenso';
  }

  const categoriaGuardada = normalizarEquipo(jugadora?.categoriaSeleccionada);
  if (equiposPermitidos.includes(categoriaGuardada)) {
    return categoriaGuardada;
  }

  if (categoriaGuardada === 'ambos' && equiposPermitidos.length > 1) {
    return 'ambos';
  }

  const equipoActualNormalizado = normalizarEquipo(equipoActual);
  if (equiposPermitidos.includes(equipoActualNormalizado)) {
    return equipoActualNormalizado;
  }

  if (equipoActualNormalizado === 'ambos' && equiposPermitidos.length > 1) {
    return 'ambos';
  }

  return equiposPermitidos[0];
};

const equipoSeleccionado = ref(obtenerEquipoSeleccionadoPermitido());
const entrenamientoSeleccionadoId = ref(null);
const inscritasEntrenamiento = ref([]);
// Guardar inscripciones organizadas de todos los entrenamientos
const todasInscritasOrganizadas = ref({});
const estadoInscripcion = ref({});
const conteoInscritas = ref({}); // NUEVO: Mapeo de conteos por entrenamiento
const unsubConteosEntrenamientos = ref({});
const toastMensaje = ref(null);
const toastTipo = ref('success');
const mensajeDetalle = ref('');
const tipoMensajeDetalle = ref('success');
const isLoadingAccion = ref(false);
const unsubEntrenamientos = ref(null);
const unsubEstadosInscripcion = ref(null);
const unsubInscripcionesDetalle = ref(null);
const unsubFeedback = ref(null);
const mostrarModalBaja = ref(false);
const motivoBaja = ref('');
const entrenamientoParaBaja = ref(null);
const tabActivo = ref('confirmadas'); // Para el modal de detalles
const cumpleaniosHoy = ref([]); // Cumpleaños de hoy
const proximoCumpleanios = ref([]); // Próximos cumpleaños (mismo día)
const eventosClub = ref([]);
const cargandoEventosClub = ref(true);
const errorEventosClub = ref('');
const cargandoInscripciones = ref({}); // Estado de carga por entrenamiento
const primeraCarga = ref(true); // Para mostrar loader en primera carga
const mvpVoteLoading = ref(false);
const mapaCargando = ref(false);
const mvpVotoSeleccionado = ref(null);
const mvpGanadoraFotoSeleccionado = ref('');
const mvpGanadoraFotoCargando = ref(false);
const cacheFotosJugadoras = ref({});
const jugadorasDisponiblesMvpSeleccionado = ref([]);
const jugadorasRegistradasPorId = ref(new Map());
const equiposDisponibles = computed(() => obtenerEquiposDisponibles());
const mostrarSelectorEquipos = computed(() => equiposDisponibles.value.length > 1);
const equiposParaEventosClub = computed(() => equipoSeleccionado.value === 'ambos'
  ? equiposDisponibles.value
  : [equipoSeleccionado.value].filter(Boolean));
const eventosClubVisibles = computed(() => {
  const inicioDeHoy = new Date();
  inicioDeHoy.setHours(0, 0, 0, 0);

  return eventosClub.value
    .filter((evento) => Array.isArray(evento.equipos)
      && evento.equipos.some((equipo) => equiposParaEventosClub.value.includes(equipo)))
    .map((evento) => {
      const fechaObjetivo = obtenerProximaFechaEventoClub(evento);
      if (evento.hora) {
        const [horas, minutos] = evento.hora.split(':').map(Number);
        fechaObjetivo.setHours(horas || 0, minutos || 0, 0, 0);
      }

      return { ...evento, fechaObjetivo };
    })
    .filter((evento) => evento.fechaObjetivo >= inicioDeHoy)
    .sort((a, b) => a.fechaObjetivo - b.fechaObjetivo);
});
const jugadoraRestringidaPorEstado = computed(() => !esAdmin.value && jugadoraExcluidaDeAsistencia(jugadoraData.value));
const mensajeBloqueoPorEstado = computed(() => {
  const estado = formatearEstadoSalud(jugadoraData.value?.estadoSalud);
  return `Tu estado actual es ${estado}. Solo administración puede modificarlo y no puedes anotarte a eventos.`;
});
const bannerMensualidad = ref({
  activo: true,
  mensaje: 'Recuerda el pago de la mensualidad. Gracias a esto seguimos existiendo.'
});
const feedbacks = ref([]);
const mostrarModalFeedback = ref(false);
const feedbackSeleccionado = ref(null);
const isReaccionandoFeedback = ref(false);
const mensajeSugerenciaClub = ref('');
const enviandoSugerenciaClub = ref(false);
const murosMensajes = ref([]);
const cargandoMurosMensajes = ref(true);
let unsubMuroMensajesClub = null;
let timeoutMensajeDetalle = null;

// Computed para obtener el entrenamiento seleccionado actualizado en tiempo real
const entrenamientoSeleccionado = computed(() => {
  if (!entrenamientoSeleccionadoId.value) return null;
  return entrenamientos.value.find(e => e.id === entrenamientoSeleccionadoId.value) || null;
});

const nombreCompletoJugadora = computed(() => {
  return `${jugadoraData.value?.nombre || ''} ${jugadoraData.value?.apellido || ''}`.trim();
});

const VENTANA_HISTORIAL_MS = 24 * 60 * 60 * 1000;
const VENTANA_ACTIVA_ENTRENAMIENTO_MS = 60 * 60 * 1000;
const DURACION_PARTIDO_DEFAULT_MS = 90 * 60 * 1000;
const VENTANA_MVP_CERRADA_MS = 2 * 60 * 60 * 1000;
const LIMITE_MVP_MAX_MS = 2 * 24 * 60 * 60 * 1000;
const ANIO_INICIO_ESTADISTICAS = 2026;
const anioActual = new Date().getFullYear();
const anioEstadisticasSeleccionado = ref(anioActual);
const aniosEstadisticasDisponibles = computed(() => {
  const anios = [];
  for (let anio = ANIO_INICIO_ESTADISTICAS; anio <= anioActual; anio += 1) {
    anios.unshift(anio);
  }
  return anios;
});

const esPartidoOAmistoso = (entrenamiento) => {
  const tipo = (entrenamiento?.tipo || '').toString().toLowerCase();
  return tipo === 'partido' || tipo === 'amistoso' || tipo === 'liga';
};

const obtenerFechaBaseEntrenamiento = (entrenamiento) => {
  if (!entrenamiento?.fecha) return null;
  const fecha = new Date(entrenamiento.fecha.seconds ? entrenamiento.fecha.seconds * 1000 : entrenamiento.fecha);
  if (Number.isNaN(fecha.getTime())) return null;
  return fecha;
};

const parseHora = (horaTexto = '') => {
  const [horas, minutos] = (horaTexto || '').split(':').map(Number);
  return {
    horas: Number.isFinite(horas) ? horas : 0,
    minutos: Number.isFinite(minutos) ? minutos : 0
  };
};

const obtenerInicioFinEvento = (entrenamiento) => {
  const base = obtenerFechaBaseEntrenamiento(entrenamiento);
  if (!base) return { inicioMs: null, finMs: null };

  const horaTexto = (entrenamiento?.hora || '').toString().trim();
  const horaFinTexto = (entrenamiento?.horaFin || '').toString().trim();
  const partes = horaTexto.split('-').map((p) => p.trim()).filter(Boolean);
  const inicio = new Date(base);
  const fin = new Date(base);

  const inicioHora = parseHora(partes[0] || '00:00');
  inicio.setHours(inicioHora.horas, inicioHora.minutos, 0, 0);

  if (horaFinTexto) {
    const finHora = parseHora(horaFinTexto);
    fin.setHours(finHora.horas, finHora.minutos, 0, 0);
  } else if (partes.length > 1) {
    const finHora = parseHora(partes[1]);
    fin.setHours(finHora.horas, finHora.minutos, 0, 0);
  } else if (esPartidoOAmistoso(entrenamiento)) {
    fin.setTime(inicio.getTime() + DURACION_PARTIDO_DEFAULT_MS);
  } else {
    fin.setTime(inicio.getTime());
  }

  return {
    inicioMs: inicio.getTime(),
    finMs: fin.getTime()
  };
};

const eventoFinalizado = (entrenamiento) => {
  const { finMs } = obtenerInicioFinEvento(entrenamiento);
  if (!Number.isFinite(finMs)) return false;

  return Date.now() > finMs;
};

const inscripcionCerrada = (entrenamiento) => eventoFinalizado(entrenamiento);

const mantenerEvento24HorasEnListado = (entrenamiento) => {
  if (esAdmin.value) return true;
  return esPartidoOAmistoso(entrenamiento);
};

const esPartidoConMvpHabilitado = (entrenamiento) => {
  const tipo = (entrenamiento?.tipo || '').toString().toLowerCase();
  return tipo === 'partido' && entrenamiento?.mvpHabilitado === true;
};

const obtenerFechaCierreMvpMs = (entrenamiento) => {
  const valor = entrenamiento?.mvpCerradaAt;
  if (!valor) return null;

  const fecha = typeof valor?.toDate === 'function'
    ? valor.toDate()
    : new Date(valor?.seconds ? valor.seconds * 1000 : valor);

  return Number.isNaN(fecha.getTime()) ? null : fecha.getTime();
};

const obtenerLimiteListadoMs = (entrenamiento) => {
  const { finMs } = obtenerInicioFinEvento(entrenamiento);
  if (!Number.isFinite(finMs)) return null;

  // Partidos con MVP: siguen activos hasta 2h post-cierre de votación, con tope de 2 días
  if (esPartidoConMvpHabilitado(entrenamiento)) {
    const limiteMaximo = finMs + LIMITE_MVP_MAX_MS;

    if (entrenamiento?.mvpCerrada === true) {
      const cierreMs = obtenerFechaCierreMvpMs(entrenamiento) ?? finMs;
      return Math.min(cierreMs + VENTANA_MVP_CERRADA_MS, limiteMaximo);
    }

    return limiteMaximo;
  }

  const ventanaExtra = mantenerEvento24HorasEnListado(entrenamiento)
    ? VENTANA_HISTORIAL_MS
    : VENTANA_ACTIVA_ENTRENAMIENTO_MS;

  return finMs + ventanaExtra;
};

const eventoVisibleEnListado = (entrenamiento) => {
  const limiteMs = obtenerLimiteListadoMs(entrenamiento);
  if (!Number.isFinite(limiteMs)) return true;

  return Date.now() <= limiteMs;
};

const eventoVisibleEnHistorialAdmin = (entrenamiento) => {
  if (!esAdmin.value) return false;

  const limiteMs = obtenerLimiteListadoMs(entrenamiento);
  if (!Number.isFinite(limiteMs)) return false;

  return Date.now() > limiteMs;
};

// Computed para obtener inscripciones organizadas del entrenamiento seleccionado
const inscritasOrganizadasRaw = computed(() => {
  if (!entrenamientoSeleccionadoId.value) {
    return { confirmadas: [], bajas: [], pendientes: [] };
  }
  return todasInscritasOrganizadas.value[entrenamientoSeleccionadoId.value] || { confirmadas: [], bajas: [], pendientes: [] };
});

const particionInscripcionesSeleccionadas = computed(() => {
  return particionarInscripcionesPorAsistencia(inscritasOrganizadasRaw.value, jugadorasRegistradasPorId.value);
});

const inscritasOrganizadas = computed(() => particionInscripcionesSeleccionadas.value.visibles);
const inscritasExcluidas = computed(() => particionInscripcionesSeleccionadas.value.excluidas);

// Función auxiliar para obtener iniciales
const obtenerIniciales = (nombre) => {
  if (!nombre) return '?';
  const partes = nombre.trim().split(' ');
  if (partes.length >= 2) {
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  }
  return nombre.substring(0, 2).toUpperCase();
};

const cargarJugadorasRegistradasMapa = async () => {
  try {
    const jugadoras = await fetchJugadorasRegistradasPorEquipo('ambos');
    jugadorasRegistradasPorId.value = new Map(jugadoras.map((jugadora) => [jugadora.id, jugadora]));
  } catch {
    jugadorasRegistradasPorId.value = new Map();
  }
};

const obtenerEstadoSaludExclusion = (estado) => {
  const map = {
    lesionada: 'Lesionada',
    recuperacion: 'En recuperación',
    vacaciones: 'De vacaciones',
    no_disponible: 'No disponible'
  };

  return map[estado] || 'No disponible';
};

const obtenerEtiquetaEstadoLista = (estadoLista) => {
  const map = {
    confirmadas: 'Confirmada',
    bajas: 'Baja',
    pendientes: 'Pendiente'
  };

  return map[estadoLista] || 'Sin estado';
};

// Verificar autenticación
if (!jugadoraAuthUser.value) {
  console.warn('⚠️ Usuario NO autenticado, redirigiendo a login-jugadora');
  router.push('/login-jugadora');
}

const entrenamientosFiltered = computed(() => {
  const resultado = entrenamientos.value
    .filter((e, index) => {
      // Filtrar por equipo: mostrar si coincide o si es "todos"
      if (e.equipo !== equipoSeleccionado.value && e.equipo !== 'todos') {
        return false;
      }

      // ✅ Validar disponibilidad por días habilitados (solo si NO es admin)
      if (!esAdmin.value && jugadoraData.value) {
        const puedeAsistir = jugadoraPuedeAsistirEntrenamiento(jugadoraData.value, e);
        if (!puedeAsistir) {
          return false;
        }
      }

      // Mantener en listado según rol y tipo de evento
      const visible = eventoVisibleEnListado(e);
      return visible;
    })
    .sort((a, b) => {
      // Ordenar por fecha: más próximo primero
      const fechaA = new Date(a.fecha?.seconds ? a.fecha.seconds * 1000 : a.fecha || 0);
      const fechaB = new Date(b.fecha?.seconds ? b.fecha.seconds * 1000 : b.fecha || 0);
      return fechaA.getTime() - fechaB.getTime();
    });

  // Log del estado del filtrado
  if (resultado.length === 0 && entrenamientos.value.length > 0) {
    console.warn(`[FILTRO] ⚠️ NINGÚN ENTRENAMIENTO VISIBLE para ${jugadoraData.value?.nombre} (${equipoSeleccionado.value})`);
    console.warn(`[DEBUG] Disponibilidad: ${JSON.stringify(jugadoraData.value?.disponibilidadEntrenamientos)}`);
  }

  return resultado;
});

const mvpHabilitadoEvento = (entrenamiento) => {
  const mvpRaw = entrenamiento?.mvpHabilitado;
  return mvpRaw === undefined || mvpRaw === null
    ? true
    : (mvpRaw === true || mvpRaw === 'true' || mvpRaw === 1);
};

const mvpCerradaEvento = (entrenamiento) => entrenamiento?.mvpCerrada === true;

// Resuelve la MVP ganadora de cualquier entrenamiento (para mostrarla en la card, no solo en el detalle)
const obtenerMvpGanadora = (entrenamiento) => {
  if (!mvpCerradaEvento(entrenamiento)) return null;

  const votos = Array.isArray(entrenamiento?.mvpVotos) ? entrenamiento.mvpVotos : [];
  const nombreFinal = (entrenamiento?.mvpGanadoraFinal || '').toString().trim();

  if (nombreFinal) {
    const enVotos = votos.find(
      (item) => (item?.nombre || '').toString().trim().toLowerCase() === nombreFinal.toLowerCase()
    );
    return enVotos || { nombre: nombreFinal, votos: 0 };
  }

  if (votos.length === 0) return null;
  return [...votos].sort((a, b) => (Number(b?.votos) || 0) - (Number(a?.votos) || 0))[0];
};

const totalMvpJugadora = computed(() => {
  const nombreJugadora = normalizarNombreMvp(nombreCompletoJugadora.value);
  if (!nombreJugadora) return 0;

  return entrenamientos.value.filter((entrenamiento) => {
    const ganadora = obtenerMvpGanadora(entrenamiento);
    return ganadora
      && obtenerAnioEstadisticaDesdeFecha(entrenamiento.fecha) === anioEstadisticasSeleccionado.value
      && normalizarNombreMvp(ganadora.nombre) === nombreJugadora;
  }).length;
});


const mvpCerradaSeleccionado = computed(() => {
  if (!entrenamientoSeleccionado.value) return false;
  return mvpCerradaEvento(entrenamientoSeleccionado.value);
});

const mvpDisponibleSeleccionado = computed(() => {
  if (!entrenamientoSeleccionado.value) return false;
  return esPartidoOAmistoso(entrenamientoSeleccionado.value)
    && mvpHabilitadoEvento(entrenamientoSeleccionado.value)
    && fechaPasada(entrenamientoSeleccionado.value);
});

const mvpPendienteSeleccionado = computed(() => {
  if (!entrenamientoSeleccionado.value) return false;
  return esPartidoOAmistoso(entrenamientoSeleccionado.value)
    && mvpHabilitadoEvento(entrenamientoSeleccionado.value)
    && !fechaPasada(entrenamientoSeleccionado.value);
});

const mvpDisponibleDesdeTextoSeleccionado = computed(() => {
  if (!entrenamientoSeleccionado.value) return '';
  const { finMs } = obtenerInicioFinEvento(entrenamientoSeleccionado.value);
  if (!Number.isFinite(finMs)) return 'Hora por confirmar';
  return new Date(finMs).toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
});

const normalizarNombreMvp = (nombre) => (nombre || '')
  .toString()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .replace(/\s+/g, ' ')
  .toLowerCase();

const construirNombreJugadoraMvp = (jugadora = {}) => {
  const nombreCompleto = `${jugadora?.nombre || ''} ${jugadora?.apellido || ''}`.trim();
  return nombreCompleto || (jugadora?.displayName || '').toString().trim();
};

const obtenerJugadorasRegistradasParaMvp = async (equipo) => {
  if (!equipo) return [];

  if (equipo === 'ambos') {
    const [ascenso, escuela] = await Promise.all([
      fetchJugadorasRegistradasPorEquipo('ascenso'),
      fetchJugadorasRegistradasPorEquipo('escuela')
    ]);

    const mapa = new Map();
    [...ascenso, ...escuela].forEach((jugadora) => {
      if (jugadora?.id && !mapa.has(jugadora.id)) {
        mapa.set(jugadora.id, jugadora);
      }
    });

    return [...mapa.values()];
  }

  return fetchJugadorasRegistradasPorEquipo(equipo);
};

const cargarJugadorasDisponiblesMvpSeleccionado = async (equipo) => {
  if (!equipo) {
    jugadorasDisponiblesMvpSeleccionado.value = [];
    return;
  }

  try {
    jugadorasDisponiblesMvpSeleccionado.value = await obtenerJugadorasRegistradasParaMvp(equipo);
  } catch {
    jugadorasDisponiblesMvpSeleccionado.value = [];
  }
};

const candidatasMvpSeleccionado = computed(() => {
  const desdeInscripciones = [
    ...inscritasOrganizadas.value.confirmadas,
    ...inscritasOrganizadas.value.bajas,
    ...inscritasOrganizadas.value.pendientes
  ]
    .map((i) => (i?.jugadoraNombre || '').trim())
    .filter(Boolean);

  return [...new Set(desdeInscripciones)].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
});

const totalVotosMvpSeleccionado = computed(() => {
  if (!Array.isArray(entrenamientoSeleccionado.value?.mvpVotos)) return 0;
  return entrenamientoSeleccionado.value.mvpVotos.reduce((total, item) => total + (Number(item?.votos) || 0), 0);
});

const liderMvpSeleccionado = computed(() => {
  if (rankingMvpSeleccionado.value.length === 0) return null;
  return rankingMvpSeleccionado.value[0];
});

const rankingMvpSeleccionado = computed(() => {
  if (!Array.isArray(entrenamientoSeleccionado.value?.mvpVotos) || entrenamientoSeleccionado.value.mvpVotos.length === 0) return [];
  return [...entrenamientoSeleccionado.value.mvpVotos]
    .sort((a, b) => (Number(b?.votos) || 0) - (Number(a?.votos) || 0))
});

const rankingMvpVisibleSeleccionado = computed(() => {
  if (!mvpCerradaSeleccionado.value) return rankingMvpSeleccionado.value;
  return rankingMvpSeleccionado.value.slice(0, 3);
});

const mvpGanadoraSeleccionado = computed(() => {
  if (!mvpCerradaSeleccionado.value) return null;

  const nombreFinal = (entrenamientoSeleccionado.value?.mvpGanadoraFinal || '').toString().trim();
  if (nombreFinal) {
    const enVotos = Array.isArray(entrenamientoSeleccionado.value?.mvpVotos)
      ? entrenamientoSeleccionado.value.mvpVotos.find(
          (item) => (item?.nombre || '').toString().trim().toLowerCase() === nombreFinal.toLowerCase()
        )
      : null;

    return enVotos || { nombre: nombreFinal, votos: 0 };
  }

  return liderMvpSeleccionado.value;
});

const obtenerFotoCandidataSeleccionada = (nombre) => {
  if (!entrenamientoSeleccionado.value || !nombre) return '';

  const jugadoraRegistrada = jugadorasDisponiblesMvpSeleccionado.value.find(
    (jugadora) => normalizarNombreMvp(construirNombreJugadoraMvp(jugadora)) === normalizarNombreMvp(nombre)
  );

  if (jugadoraRegistrada) {
    return jugadoraRegistrada.fotoPerfil || jugadoraRegistrada.foto || jugadoraRegistrada.photoURL || jugadoraRegistrada.imagen || jugadoraRegistrada.urlFoto || '';
  }

  const convocadas = Array.isArray(entrenamientoSeleccionado.value.jugadorasConvocadas)
    ? entrenamientoSeleccionado.value.jugadorasConvocadas
    : [];

  const candidata = convocadas.find((j) => (j?.nombre || '').trim().toLowerCase() === nombre.trim().toLowerCase());
  if (!candidata) return '';

  return candidata.fotoPerfil || candidata.foto || candidata.imagen || candidata.photoURL || candidata.urlFoto || '';
};

const normalizarNombre = (nombre) => (nombre || '').toString().trim().toLowerCase();

const obtenerJugadoraIdGanadoraSeleccionada = () => {
  const nombreGanadora = normalizarNombre(mvpGanadoraSeleccionado.value?.nombre);
  if (!nombreGanadora) return null;

  const encontradaEnRegistro = jugadorasDisponiblesMvpSeleccionado.value.find(
    (jugadora) => normalizarNombre(construirNombreJugadoraMvp(jugadora)) === nombreGanadora && jugadora?.id
  );

  if (encontradaEnRegistro?.id) return encontradaEnRegistro.id;

  const inscripciones = [
    ...inscritasOrganizadas.value.confirmadas,
    ...inscritasOrganizadas.value.bajas,
    ...inscritasOrganizadas.value.pendientes
  ];

  const encontradaEnInscripciones = inscripciones.find(
    (item) => normalizarNombre(item?.jugadoraNombre) === nombreGanadora && item?.jugadoraId
  );

  if (encontradaEnInscripciones?.jugadoraId) return encontradaEnInscripciones.jugadoraId;

  const convocadas = Array.isArray(entrenamientoSeleccionado.value?.jugadorasConvocadas)
    ? entrenamientoSeleccionado.value.jugadorasConvocadas
    : [];
  const encontradaEnConvocadas = convocadas.find(
    (item) => normalizarNombre(item?.nombre) === nombreGanadora && item?.id
  );

  return encontradaEnConvocadas?.id || null;
};

const obtenerFotoPerfilJugadora = async (jugadoraId) => {
  if (!jugadoraId) return '';
  if (cacheFotosJugadoras.value[jugadoraId]) return cacheFotosJugadoras.value[jugadoraId];

  const snap = await getDoc(doc(db, 'jugadoraRegistro', jugadoraId));
  if (!snap.exists()) return '';

  const data = snap.data() || {};
  const foto = data.fotoPerfil || data.foto || data.photoURL || data.imagen || data.urlFoto || '';
  if (foto) {
    cacheFotosJugadoras.value[jugadoraId] = foto;
  }
  return foto;
};

const resolverFotoMvpGanadoraSeleccionada = async () => {
  mvpGanadoraFotoSeleccionado.value = '';

  if (!mvpGanadoraSeleccionado.value?.nombre) return;

  const fotoConvocada = obtenerFotoCandidataSeleccionada(mvpGanadoraSeleccionado.value.nombre);
  if (fotoConvocada) {
    mvpGanadoraFotoSeleccionado.value = fotoConvocada;
    return;
  }

  const jugadoraId = obtenerJugadoraIdGanadoraSeleccionada();
  if (!jugadoraId) return;

  try {
    mvpGanadoraFotoCargando.value = true;
    const fotoPerfil = await obtenerFotoPerfilJugadora(jugadoraId);
    mvpGanadoraFotoSeleccionado.value = fotoPerfil || '';
  } catch {
    mvpGanadoraFotoSeleccionado.value = '';
  } finally {
    mvpGanadoraFotoCargando.value = false;
  }
};

watch(
  () => [
    entrenamientoSeleccionado.value?.id,
    mvpGanadoraSeleccionado.value?.nombre,
    inscritasOrganizadas.value.confirmadas.length,
    inscritasOrganizadas.value.bajas.length,
    inscritasOrganizadas.value.pendientes.length
  ],
  () => {
    resolverFotoMvpGanadoraSeleccionada();
  },
  { immediate: true }
);

watch(
  () => entrenamientoSeleccionado.value?.equipo,
  (equipo) => {
    cargarJugadorasDisponiblesMvpSeleccionado(equipo || '');
  },
  { immediate: true }
);

const puedeVotarMvpSeleccionado = computed(() => {
  return !!jugadoraAuthUser.value
    && !esAdmin.value
    && mvpDisponibleSeleccionado.value
    && !mvpYaVotadoSeleccionado.value
    && !mvpCerradaSeleccionado.value;
});

const mvpYaVotadoSeleccionado = computed(() => {
  const uid = jugadoraAuthUser.value?.uid;
  if (!uid || !entrenamientoSeleccionado.value) return false;

  const votosRegistrados = entrenamientoSeleccionado.value.mvpVotantes;
  if (!votosRegistrados || typeof votosRegistrados !== 'object') return false;

  return !!votosRegistrados[uid];
});

const cargarVotoMvpSeleccionado = (entrenamientoId) => {
  if (!entrenamientoId) {
    mvpVotoSeleccionado.value = null;
    return;
  }

  const uid = jugadoraAuthUser.value?.uid;
  const votosRegistrados = entrenamientoSeleccionado.value?.mvpVotantes;
  mvpVotoSeleccionado.value = (uid && votosRegistrados && typeof votosRegistrados === 'object')
    ? votosRegistrados[uid]
    : null;
};

const votarMvpSeleccionado = async (jugadoraNombre) => {
  if (!entrenamientoSeleccionado.value?.id || !puedeVotarMvpSeleccionado.value || mvpVoteLoading.value) return;
  if (mvpYaVotadoSeleccionado.value || mvpVotoSeleccionado.value === jugadoraNombre) return;

  mvpVoteLoading.value = true;
  try {
    const votosActualizados = await votarMvpEntrenamiento(
      entrenamientoSeleccionado.value.id,
      jugadoraAuthUser.value.uid,
      jugadoraNombre
    );

    const idx = entrenamientos.value.findIndex(e => e.id === entrenamientoSeleccionado.value.id);
    if (idx !== -1) {
      entrenamientos.value[idx] = {
        ...entrenamientos.value[idx],
        mvpVotos: votosActualizados.mvpVotos,
        mvpVotantes: votosActualizados.mvpVotantes
      };
    }

    mvpVotoSeleccionado.value = jugadoraNombre;
    mostrarToast('¡Tu voto MVP fue registrado!', 'success');
  } catch (err) {
    mostrarToast(err?.message || 'No se pudo registrar el voto MVP', 'error');
  } finally {
    mvpVoteLoading.value = false;
  }
};

const rachaReciente = computed(() => {
  const historialConRespuesta = entrenamientos.value
    .filter(e => e.equipo === equipoSeleccionado.value && (!jugadoraData.value || jugadoraPuedeAsistirEntrenamiento(jugadoraData.value, e)))
    .map(e => {
      const fecha = new Date(e.fecha?.seconds ? e.fecha.seconds * 1000 : e.fecha || 0);
      return {
        id: e.id,
        fechaMs: Number.isNaN(fecha.getTime()) ? 0 : fecha.getTime(),
        estado: estadoInscripcion.value[e.id]
      };
    })
    .filter(item => item.estado === 'confirmada' || item.estado === 'baja')
    .sort((a, b) => b.fechaMs - a.fechaMs);

  if (!historialConRespuesta.length) return null;

  const estadoBase = historialConRespuesta[0].estado;
  let cantidad = 0;

  for (const item of historialConRespuesta) {
    if (item.estado !== estadoBase) break;
    cantidad += 1;
  }

  return {
    estado: estadoBase,
    cantidad
  };
});

const esEntrenamientoContabilizable = (entrenamiento) => {
  if (!entrenamiento || entrenamiento.equipo !== equipoSeleccionado.value) return false;
  return !esPartidoOAmistoso(entrenamiento);
};

const totalesEstadisticasJugadora = ref({ goles: 0, asistencias: 0 });
const cargandoEstadisticasJugadora = ref(false);
const errorEstadisticasJugadora = ref('');

const estadisticasJugadora = computed(() => {
  const entrenamientosTemporada = entrenamientos.value.filter(
    (entrenamiento) => esEntrenamientoContabilizable(entrenamiento) && (!jugadoraData.value || jugadoraCuentaParaAsistencia(jugadoraData.value, entrenamiento))
  );
  
  const confirmadas = entrenamientosTemporada.filter(
    (entrenamiento) => estadoInscripcion.value[entrenamiento.id] === 'confirmada'
  ).length;
  
  const total = entrenamientosTemporada.length;
  
  return {
    confirmadas,
    total,
    goles: totalesEstadisticasJugadora.value.goles,
    asistencias: totalesEstadisticasJugadora.value.asistencias,
    mvp: totalMvpJugadora.value
  };
});

const porcentajeAsistencia = computed(() => {
  const { confirmadas, total } = estadisticasJugadora.value;
  if (total === 0) return 0;
  return Math.round((confirmadas / total) * 100);
});

const esAdmin = computed(() => userRole.value === 'admin');

const historialEntrenamientos = computed(() => {
  return entrenamientos.value
    .filter(e => e.equipo === equipoSeleccionado.value && eventoVisibleEnHistorialAdmin(e))
    .sort((a, b) => {
      // Ordenar por fecha: más reciente primero en el historial
      const fechaA = new Date(a.fecha?.seconds ? a.fecha.seconds * 1000 : a.fecha || 0);
      const fechaB = new Date(b.fecha?.seconds ? b.fecha.seconds * 1000 : b.fecha || 0);
      return fechaB.getTime() - fechaA.getTime();
    });
});

const esConvocada = (entrenamiento) => {
  if (!entrenamiento.esConvocatoria) {
    return true; // Si no es convocatoria, todos pueden inscribirse
  }
  if (!entrenamiento.jugadorasConvocadas || !jugadoraAuthUser.value) {
    return false; // Si es convocatoria pero no hay lista o no hay usuario, no puede
  }
  // Verificar si el UID del usuario está en la lista de jugadoras convocadas
  return entrenamiento.jugadorasConvocadas.some(j => j.id === jugadoraAuthUser.value.uid);
};

const isLoading = computed(() => isLoadingEntrenamientos.value);

// Verificar si la fecha del entrenamiento ya pasó
const fechaPasada = (entrenamiento) => {
  const { finMs } = obtenerInicioFinEvento(entrenamiento);
  return Number.isFinite(finMs) ? Date.now() > finMs : false;
};

const cambiarEquipo = (equipo) => {
  primeraCarga.value = true; // Mostrar loader al cambiar equipo
  equipoSeleccionado.value = equipo;
  cargarProximoCumpleanios();
  if (jugadoraAuthUser.value?.uid) {
    actualizarCategoriaSeleccionadaJugadora(jugadoraAuthUser.value.uid, equipo);
  }
  cargarEntrenamientos();
};

const cargarEntrenamientos = () => {
  // Limpiar listener anterior si existe
  if (unsubEntrenamientos.value) {
    unsubEntrenamientos.value();
    unsubEntrenamientos.value = null;
  }
  
  // Limpiar estado de detalle previo
  todasInscritasOrganizadas.value = {};
  cargandoInscripciones.value = {};
  
  // Iniciar listener en tiempo real de entrenamientos
  unsubEntrenamientos.value = escucharEntrenamientosPorEquipo(equipoSeleccionado.value, async () => {
    // Si no hay entrenamientos, ocultar loader inmediatamente
    if (entrenamientos.value.length === 0) {
      primeraCarga.value = false;
      entrenamientoSeleccionadoId.value = null;
      return;
    }

    if (entrenamientoSeleccionadoId.value && !entrenamientos.value.some(e => e.id === entrenamientoSeleccionadoId.value)) {
      entrenamientoSeleccionadoId.value = null;
    }

    if (primeraCarga.value) {
      setTimeout(() => {
        primeraCarga.value = false;
      }, 150);
    }
  });
};

const contarInscritas = (entrenamientoId) => {
  const conteo = conteoInscritas.value[entrenamientoId];
  if (!conteo) return 0;
  return conteo.confirmadas + conteo.bajas + conteo.pendientes;
};

const contarConfirmadas = (entrenamientoId) => {
  return conteoInscritas.value[entrenamientoId]?.confirmadas || 0;
};

const contarExcluidas = (entrenamientoId) => {
  return conteoInscritas.value[entrenamientoId]?.excluidas || 0;
};

const limpiarListenersConteoEntrenamientos = (idsMantener = []) => {
  const idsPermitidos = new Set(idsMantener);

  Object.entries(unsubConteosEntrenamientos.value).forEach(([entrenamientoId, unsubscribe]) => {
    if (idsPermitidos.has(entrenamientoId)) return;

    if (typeof unsubscribe === 'function') {
      unsubscribe();
    }

    delete unsubConteosEntrenamientos.value[entrenamientoId];
  });
};

const sincronizarConteosEntrenamientosVisibles = () => {
  const entrenamientosVisibles = entrenamientosFiltered.value;
  const idsVisibles = entrenamientosVisibles.map((entrenamiento) => entrenamiento.id);

  limpiarListenersConteoEntrenamientos(idsVisibles);

  entrenamientosVisibles.forEach((entrenamiento) => {
    if (unsubConteosEntrenamientos.value[entrenamiento.id]) return;

    unsubConteosEntrenamientos.value[entrenamiento.id] = escucharInscripcionesEntrenamiento(
      entrenamiento.id,
      (organizadas) => {
        const { visibles, excluidas } = particionarInscripcionesPorAsistencia(organizadas, jugadorasRegistradasPorId.value);
        conteoInscritas.value = {
          ...conteoInscritas.value,
          [entrenamiento.id]: {
            confirmadas: visibles.confirmadas.length,
            bajas: visibles.bajas.length,
            pendientes: visibles.pendientes.length,
            excluidas: excluidas.length
          }
        };
      },
      () => entrenamientos.value.find((item) => item.id === entrenamiento.id)
    );
  });
};

const estaInscrita = (entrenamientoId) => {
  const estado = estadoInscripcion.value[entrenamientoId];
  // Considera inscrita si está confirmada (no pendiente ni baja)
  return estado === 'confirmada';
};

const verDetalles = (entrenamiento) => {
  entrenamientoSeleccionadoId.value = entrenamiento.id;
  mapaCargando.value = Boolean(obtenerMapaEmbedUrl(entrenamiento));
  cargarVotoMvpSeleccionado(entrenamiento.id);
  mensajeDetalle.value = '';
};

const limpiarListenerInscripcionesDetalle = () => {
  if (unsubInscripcionesDetalle.value) {
    unsubInscripcionesDetalle.value();
    unsubInscripcionesDetalle.value = null;
  }
};

const suscribirInscripcionesDetalle = (entrenamientoId) => {
  limpiarListenerInscripcionesDetalle();

  if (!entrenamientoId) return;

  cargandoInscripciones.value = {
    ...cargandoInscripciones.value,
    [entrenamientoId]: true
  };

  unsubInscripcionesDetalle.value = escucharInscripcionesEntrenamiento(entrenamientoId, (organizadas) => {
    const { visibles, excluidas } = particionarInscripcionesPorAsistencia(organizadas, jugadorasRegistradasPorId.value);
    conteoInscritas.value[entrenamientoId] = {
      confirmadas: visibles.confirmadas.length,
      bajas: visibles.bajas.length,
      pendientes: visibles.pendientes.length,
      excluidas: excluidas.length
    };

    todasInscritasOrganizadas.value[entrenamientoId] = organizadas;
    cargandoInscripciones.value[entrenamientoId] = false;
  }, () => entrenamientos.value.find(e => e.id === entrenamientoId));
};

const mostrarMensajeDetalle = (mensaje, tipo = 'success') => {
  mensajeDetalle.value = mensaje;
  tipoMensajeDetalle.value = tipo;
  if (timeoutMensajeDetalle) clearTimeout(timeoutMensajeDetalle);
  timeoutMensajeDetalle = setTimeout(() => {
    mensajeDetalle.value = '';
  }, 3000);
};

const handleInscribirse = async (entrenamiento) => {
  if (!jugadoraData.value) return;

  if (inscripcionCerrada(entrenamiento)) {
    mostrarToast('El horario de inscripción para este entrenamiento ya finalizó.', 'error');
    return;
  }

  if (jugadoraRestringidaPorEstado.value) {
    mostrarToast(mensajeBloqueoPorEstado.value, 'error');
    return;
  }

  // Bloquear si es convocatoria y no está convocada (excepto admin)
  if (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin.value) {
    mostrarToast('No estás en la lista de convocadas para este partido.', 'error');
    return;
  }
  
  // Validar que tengamos los datos necesarios
  const nombreCompleto = `${jugadoraData.value.nombre || ''} ${jugadoraData.value.apellido || ''}`.trim();
  if (!nombreCompleto) {
    // // console.error('Datos de jugadora incompletos:', jugadoraData.value);
    mostrarToast('Error: datos de perfil incompletos', 'error');
    return;
  }
  
  
  isLoadingAccion.value = true;
  const success = await inscribirseEntrenamiento(
    entrenamiento.id,
    jugadoraAuthUser.value.uid,
    nombreCompleto
  );

  if (success) {
    estadoInscripcion.value = {
      ...estadoInscripcion.value,
      [entrenamiento.id]: 'confirmada'
    };
    mostrarToast('¡Asistencia confirmada!', 'success');
    if (entrenamientoSeleccionadoId.value === entrenamiento.id) {
      mostrarMensajeDetalle('✅ Asistencia confirmada correctamente', 'success');
    }
  } else {
    mostrarToast(errorInscripciones.value || 'Error al inscribirse', 'error');
  }
  isLoadingAccion.value = false;
};

const abrirModalBaja = (entrenamiento) => {
  if (jugadoraRestringidaPorEstado.value) {
    mostrarToast(mensajeBloqueoPorEstado.value, 'error');
    return;
  }

  // Bloquear si es convocatoria y no está convocada (excepto admin)
  if (entrenamiento.esConvocatoria && !esConvocada(entrenamiento) && !esAdmin.value) {
    mostrarToast('No estás en la lista de convocadas para este partido.', 'error');
    return;
  }
  entrenamientoParaBaja.value = entrenamiento;
  motivoBaja.value = '';
  mostrarModalBaja.value = true;
};

const cerrarModalBaja = () => {
  mostrarModalBaja.value = false;
  entrenamientoParaBaja.value = null;
  motivoBaja.value = '';
};

const confirmarBaja = async () => {
  if (!entrenamientoParaBaja.value) return;
  
  isLoadingAccion.value = true;
  const success = await desuscribirseEntrenamiento(
    entrenamientoParaBaja.value.id,
    jugadoraAuthUser.value.uid,
    motivoBaja.value
  );

  if (success) {
    estadoInscripcion.value = {
      ...estadoInscripcion.value,
      [entrenamientoParaBaja.value.id]: 'baja'
    };
    mostrarToast('Te diste de baja correctamente', 'success');
    if (entrenamientoSeleccionadoId.value === entrenamientoParaBaja.value.id) {
      mostrarMensajeDetalle('✕ Te diste de baja correctamente', 'error');
    }
    cerrarModalBaja();
  } else {
    mostrarToast(errorInscripciones.value || 'Error al darse de baja', 'error');
  }
  isLoadingAccion.value = false;
};

// Función para que admin cambie el estado de inscripción
const cambiarEstadoJugadora = async (inscripcionId, nuevoEstado) => {
  if (!esAdmin.value) return;
  
  isLoadingAccion.value = true;
  const success = await cambiarEstadoInscripcion(inscripcionId, nuevoEstado);

  if (success) {
    const mensajes = {
      confirmada: 'Jugadora marcada como confirmada',
      baja: 'Jugadora marcada como baja',
      pendiente: 'Jugadora marcada como pendiente'
    };
    mostrarToast(mensajes[nuevoEstado] || 'Estado actualizado', 'success');
  } else {
    mostrarToast('Error al cambiar estado', 'error');
  }
  isLoadingAccion.value = false;
};

const mostrarToast = (mensaje, tipo) => {
  toastMensaje.value = mensaje;
  toastTipo.value = tipo;
  setTimeout(() => {
    toastMensaje.value = null;
  }, 3000);
};

const formatearFecha = (date) => {
  if (!date) return '-';
  const d = new Date(date.seconds ? date.seconds * 1000 : date);
  return d.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

const formatearFechaInscripcion = (date) => {
  if (!date) return '-';
  const d = new Date(date.seconds ? date.seconds * 1000 : date);
  return d.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatearEstadoSalud = (estado) => {
  const map = {
    disponible: 'Disponible',
    lesionada: 'Lesionada',
    recuperacion: 'En recuperación',
    vacaciones: 'De vacaciones',
    no_disponible: 'No disponible'
  };
  return map[estado] || 'Disponible';
};

const obtenerTextoMapa = (entrenamiento) => {
  const ubicacionMapa = (entrenamiento?.ubicacionMapa || '').toString().trim();
  if (ubicacionMapa) return ubicacionMapa;
  return (entrenamiento?.lugar || '').toString().trim();
};

const obtenerMapaUrl = (entrenamiento) => {
  const texto = obtenerTextoMapa(entrenamiento);
  if (!texto) return '';
  return `https://www.google.com/maps?q=${encodeURIComponent(texto)}`;
};

const obtenerMapaEmbedUrl = (entrenamiento) => {
  const texto = obtenerTextoMapa(entrenamiento);
  if (!texto) return '';
  return `https://www.google.com/maps?q=${encodeURIComponent(texto)}&output=embed`;
};

const abrirMapa = (entrenamiento) => {
  const url = obtenerMapaUrl(entrenamiento);
  if (!url) return;
  window.open(url, '_blank', 'noopener,noreferrer');
};

const cargarBannerMensualidad = async () => {
  try {
    const eventos = await obtenerEventosEspeciales();
    const banner = eventos?.bannerMensualidad || {};
    bannerMensualidad.value = {
      activo: typeof banner?.activo === 'boolean' ? banner.activo : true,
      mensaje: (banner?.mensaje || '').toString().trim() || 'Recuerda el pago de la mensualidad. Gracias a esto seguimos existiendo.'
    };
  } catch {
    bannerMensualidad.value = {
      activo: true,
      mensaje: 'Recuerda el pago de la mensualidad. Gracias a esto seguimos existiendo.'
    };
  }
};

// Función para calcular cumpleaños de hoy y próximos
// Función para calcular similitud de nombres (Levenshtein distance)
const calcularSimilitudNombre = (nombre1, nombre2) => {
  const a = (nombre1 || '').toString().trim().toLowerCase().replace(/[áéíóúñ]/g, c => {
    const map = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ñ: 'n' };
    return map[c] || c;
  });
  const b = (nombre2 || '').toString().trim().toLowerCase().replace(/[áéíóúñ]/g, c => {
    const map = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ñ: 'n' };
    return map[c] || c;
  });
  
  if (a === b) return 1.0;
  if (a.length === 0 || b.length === 0) return 0;
  
  const m = a.length;
  const n = b.length;
  const dp = Array(n + 1).fill(0).map(() => Array(m + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[0][i] = i;
  for (let j = 0; j <= n; j++) dp[j][0] = j;
  
  for (let j = 1; j <= n; j++) {
    for (let i = 1; i <= m; i++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j][i] = Math.min(
        dp[j][i - 1] + 1,
        dp[j - 1][i] + 1,
        dp[j - 1][i - 1] + costo
      );
    }
  }
  
  const max = Math.max(m, n);
  return 1 - (dp[n][m] / max);
};

let solicitudEstadisticasJugadora = 0;

const cargarEstadisticasJugadora = async (uid, jugadora, anio, sincronizar = true) => {
  const solicitudActual = ++solicitudEstadisticasJugadora;
  totalesEstadisticasJugadora.value = { goles: 0, asistencias: 0 };
  cargandoEstadisticasJugadora.value = Boolean(uid);
  errorEstadisticasJugadora.value = '';
  if (!uid) return;

  try {
    if (sincronizar) {
      const equiposConEstadisticas = obtenerEquiposJugadoraDesdeDatos(jugadora)
        .filter((equipo) => equipo === 'ascenso' || equipo === 'serieC');
      await Promise.all(equiposConEstadisticas.map(sincronizarEstadisticasEquipo));
    }

    const totales = await obtenerTotalesEstadisticasJugadora(uid, anio);
    if (
      solicitudActual !== solicitudEstadisticasJugadora
      || uid !== jugadoraAuthUser.value?.uid
      || anio !== anioEstadisticasSeleccionado.value
    ) return;

    totalesEstadisticasJugadora.value = {
      goles: Number(totales.goles || 0),
      asistencias: Number(totales.asistencias || 0)
    };
  } catch (err) {
    console.error('Error cargando estadísticas de la jugadora:', err);
    if (solicitudActual === solicitudEstadisticasJugadora) {
      errorEstadisticasJugadora.value = 'No se pudieron cargar las estadísticas.';
    }
  } finally {
    if (solicitudActual === solicitudEstadisticasJugadora) {
      cargandoEstadisticasJugadora.value = false;
    }
  }
};

const recargarEstadisticasJugadora = () => {
  cargarEstadisticasJugadora(
    jugadoraAuthUser.value?.uid,
    jugadoraData.value,
    anioEstadisticasSeleccionado.value
  );
};

const cargarEventosClub = async () => {
  cargandoEventosClub.value = true;
  errorEventosClub.value = '';
  try {
    eventosClub.value = await obtenerEventosClub();
  } catch (error) {
    console.error('Error cargando eventos del club:', error);
    errorEventosClub.value = error.message || 'Error desconocido';
    eventosClub.value = [];
  } finally {
    cargandoEventosClub.value = false;
  }
};

const cargarProximoCumpleanios = async () => {
  try {
    const snapshot = await getDocs(collection(db, 'jugadoraRegistro'));
    const todasJugadoras = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const anioActual = hoy.getFullYear();

    const jugadorasConCumple = todasJugadoras
      .filter(jugadora => jugadora.fechaNacimiento)
      .map(jugadora => {
        const [anioNacimiento, mes, dia] = jugadora.fechaNacimiento.split('-').map(Number);
        let fechaCumple = new Date(anioActual, mes - 1, dia);
        fechaCumple.setHours(0, 0, 0, 0);

        if (fechaCumple < hoy) {
          fechaCumple = new Date(anioActual + 1, mes - 1, dia);
        }

        const edad = fechaCumple.getFullYear() - anioNacimiento;
        return {
          nombre: `${jugadora.nombre} ${jugadora.apellido}`,
          fechaCumple: fechaCumple,
          edad: edad,
          anioNacimiento: anioNacimiento
        };
      })
      .filter(jugadora => !Number.isNaN(jugadora.fechaCumple.getTime()));

    const aniversarios = eventosClubVisibles.value
      .filter(evento => evento.tipo === 'aniversario')
      .map(evento => ({
        nombre: evento.titulo,
        fecha: evento.fechaObjetivo,
        esAniversario: true
      }));

    const esMismoDia = (fechaA, fechaB) => fechaA.getFullYear() === fechaB.getFullYear()
      && fechaA.getMonth() === fechaB.getMonth()
      && fechaA.getDate() === fechaB.getDate();
    const diasDesdeHoy = (fecha) => {
      const fechaUtc = Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
      const hoyUtc = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
      return Math.round((fechaUtc - hoyUtc) / 86400000);
    };

    const cumpleaniosHoyLista = jugadorasConCumple.filter(jugadora => esMismoDia(jugadora.fechaCumple, hoy));
    const aniversariosHoy = aniversarios.filter(evento => esMismoDia(evento.fecha, hoy));
    cumpleaniosHoy.value = [
      ...cumpleaniosHoyLista.map(jugadora => ({
        nombre: jugadora.nombre,
        edad: jugadora.edad,
        esAniversario: false,
        fechaFormateada: jugadora.fechaCumple.toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long'
        }),
        diasRestantes: 0
      })),
      ...aniversariosHoy.map(evento => ({
        nombre: 'Aniversario del club',
        esAniversario: true,
        fechaFormateada: evento.fecha.toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long'
        }),
        diasRestantes: 0
      }))
    ];

    const cumpleaniosFuturos = jugadorasConCumple.filter(jugadora => jugadora.fechaCumple > hoy);
    const proximaFechaCumpleanios = cumpleaniosFuturos
      .map(jugadora => jugadora.fechaCumple)
      .sort((a, b) => a - b)[0];
    const proximaFechaAniversario = aniversarios
      .map(evento => evento.fecha)
      .filter(fecha => fecha > hoy)
      .sort((a, b) => a - b)[0];
    const fechasProximas = [proximaFechaCumpleanios, proximaFechaAniversario].filter(Boolean);

    if (fechasProximas.length === 0) {
      proximoCumpleanios.value = [];
      return;
    }

    const fechaProxima = fechasProximas.sort((a, b) => a - b)[0];
    const diasRestantes = diasDesdeHoy(fechaProxima);
    const cumpleaniosMismoDia = cumpleaniosFuturos
      .filter(jugadora => esMismoDia(jugadora.fechaCumple, fechaProxima))
      .map(jugadora => ({
        nombre: jugadora.nombre,
        edad: jugadora.edad,
        fecha: jugadora.fechaCumple,
        esAniversario: false,
        diasRestantes,
        fechaFormateada: jugadora.fechaCumple.toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long'
        })
      }));
    const aniversariosMismoDia = aniversarios
      .filter(evento => esMismoDia(evento.fecha, fechaProxima))
      .map(evento => ({
        nombre: 'Aniversario del club',
        fecha: evento.fecha,
        esAniversario: true,
        diasRestantes,
        fechaFormateada: evento.fecha.toLocaleDateString('es-ES', {
          day: 'numeric',
          month: 'long'
        })
      }));

    proximoCumpleanios.value = [...cumpleaniosMismoDia, ...aniversariosMismoDia];
  } catch (err) {
    console.error('Error cargando cumpleaños:', err);
  }
};

// Funciones para feedback
const feedbacksPendientes = computed(() => 
  feedbacks.value.filter(f => !f.reaccion) // Solo mostrar feedbacks sin respuesta
);

const abrirModalFeedback = async (feedback) => {
  // NO marcar como leído aquí, solo cuando el usuario reacciona
  feedbackSeleccionado.value = feedback;
  mostrarModalFeedback.value = true;
};

const cerrarModalFeedback = () => {
  mostrarModalFeedback.value = false;
  feedbackSeleccionado.value = null;
};

const reaccionarFeedback = async (reaccion) => {
  if (!feedbackSeleccionado.value?.id) return;
  
  isReaccionandoFeedback.value = true;
  try {
    // Guardar que fue confirmado (se registra reaccion + timestamp de reaccionadoAt)
    await agregarReaccionFeedback(feedbackSeleccionado.value.id, reaccion);
    mostrarToast('¡Mensaje confirmado!', 'success');
    
    // Cerrar modal después de 500ms para que se vea el toast
    // El feedback desaparecerá because el listener filtra por reaccion == null
    setTimeout(async () => {
      cerrarModalFeedback();
    }, 500);
  } catch (err) {
    mostrarToast('Error al confirmar: ' + err.message, 'error');
  } finally {
    isReaccionandoFeedback.value = false;
  }
};

const enviarSugerenciaClubDesdeFormulario = async (mensaje) => {
  const texto = (mensaje || '').trim();

  if (!texto) {
    mostrarToast(' tu sugerencia antes de enviar', 'error');
    return;
  }

  if (!jugadoraAuthUser.value?.uid) {
    mostrarToast('Necesitás estar logueada para enviar la sugerencia', 'error');
    return;
  }

  try {
    enviandoSugerenciaClub.value = true;
    await enviarSugerenciaClubFirebase({
      jugadoraId: jugadoraAuthUser.value.uid,
      nombre: jugadoraData.value?.nombre || '',
      apellido: jugadoraData.value?.apellido || '',
      equipo: equipoSeleccionado.value || jugadoraData.value?.equipo || '',
      mensaje: texto
    });

    mensajeSugerenciaClub.value = '';
    mostrarToast('¡Sugerencia enviada con éxito!', 'success');
  } catch (err) {
    console.error('Error enviando sugerencia del club:', err);
    mostrarToast(err?.message || 'No se pudo enviar la sugerencia.', 'error');
  } finally {
    enviandoSugerenciaClub.value = false;
  }
};

const handleLogout = async () => {
  await logoutJugadora();
  router.push('/');
};

const alternarLikeMensajeClub = async (item) => {
  const uid = jugadoraAuthUser.value?.uid;
  if (!uid) {
    mostrarToast('Necesitás estar logueada para reaccionar', 'error');
    return;
  }

  const yaLeGustaba = (item.likes || []).includes(uid);
  try {
    await alternarLikeSugerenciaClub(item.id, uid, yaLeGustaba);
  } catch (err) {
    console.error('Error al reaccionar al mensaje:', err);
    mostrarToast('No se pudo registrar tu reacción.', 'error');
  }
};

onMounted(async () => {
  cargarJugadorasRegistradasMapa();
  cargarEntrenamientos();
  cargarBannerMensualidad();
  await cargarEventosClub();
  await cargarProximoCumpleanios();

  unsubMuroMensajesClub = escucharMuroMensajesClub((datos) => {
    murosMensajes.value = datos;
    cargandoMurosMensajes.value = false;
  }, () => {
    cargandoMurosMensajes.value = false;
  });
});

// Watch para el listener de feedback (se suscribe cuando el UID esté disponible)
watch(
  () => jugadoraAuthUser.value?.uid,
  (uid) => {
    if (unsubEstadosInscripcion.value) {
      unsubEstadosInscripcion.value();
      unsubEstadosInscripcion.value = null;
    }

    estadoInscripcion.value = {};

    if (!uid) return;

    unsubEstadosInscripcion.value = escucharEstadosInscripcionJugadora(uid, (estados) => {
      estadoInscripcion.value = estados;
    });
  },
  { immediate: true }
);

watch(
  [
    () => jugadoraAuthUser.value?.uid,
    () => Boolean(jugadoraData.value),
    () => jugadoraData.value?.equipo,
    () => JSON.stringify(jugadoraData.value?.equipos || []),
    () => anioEstadisticasSeleccionado.value
  ],
  ([uid, perfilDisponible, equipo, equipos, anio], valoresAnteriores) => {
    const debeSincronizar = !valoresAnteriores
      || valoresAnteriores[0] !== uid
      || valoresAnteriores[1] !== perfilDisponible
      || valoresAnteriores[2] !== equipo
      || valoresAnteriores[3] !== equipos;

    cargarEstadisticasJugadora(uid, jugadoraData.value, anio, debeSincronizar);
  },
  { immediate: true }
);

watch(
  () => entrenamientoSeleccionadoId.value,
  (entrenamientoId) => {
    if (!entrenamientoId) {
      limpiarListenerInscripcionesDetalle();
      return;
    }

    suscribirInscripcionesDetalle(entrenamientoId);
  },
  { immediate: true }
);

watch(
  () => entrenamientosFiltered.value.map((entrenamiento) => entrenamiento.id).join('|'),
  () => {
    sincronizarConteosEntrenamientosVisibles();
  },
  { immediate: true }
);

watch(
  () => jugadoraAuthUser.value?.uid,
  (uid) => {
    
    // Limpiar listener anterior si existe
    if (unsubFeedback.value) {
      unsubFeedback.value();
    }
    
    // Suscribirse si hay UID disponible
    if (uid) {
      try {
        unsubFeedback.value = escucharFeedbackJugadora(uid, (data) => {
          feedbacks.value = data;
        });
      } catch (err) {
        console.error('❌ Error al suscribirse al listener de feedback:', err);
      }
    } else {
      console.warn('⚠️ UID no disponible aún en el watch de feedback');
    }
  },
  { immediate: true }
);

watch(
  [
    () => jugadoraData.value?.equipo,
    () => JSON.stringify(jugadoraData.value?.equipos || []),
    () => jugadoraData.value?.categoriaSeleccionada
  ],
  async () => {
    const equipoPermitido = obtenerEquipoSeleccionadoPermitido(jugadoraData.value, equipoSeleccionado.value);
    if (!equipoPermitido) return;

    const huboCambio = equipoSeleccionado.value !== equipoPermitido;
    equipoSeleccionado.value = equipoPermitido;

    if (jugadoraAuthUser.value?.uid && jugadoraData.value?.categoriaSeleccionada !== equipoPermitido) {
      await actualizarCategoriaSeleccionadaJugadora(jugadoraAuthUser.value.uid, equipoPermitido);
    }

    if (huboCambio) {
      primeraCarga.value = true;
      cargarEntrenamientos();
      cargarProximoCumpleanios();
    }
  },
  { immediate: true }
);

// Limpiar listeners cuando se desmonta el componente
onUnmounted(() => {
  if (timeoutMensajeDetalle) {
    clearTimeout(timeoutMensajeDetalle);
    timeoutMensajeDetalle = null;
  }

  if (typeof unsubMuroMensajesClub === 'function') {
    unsubMuroMensajesClub();
    unsubMuroMensajesClub = null;
  }

  // Limpiar listener de entrenamientos
  if (unsubEntrenamientos.value) {
    unsubEntrenamientos.value();
  }

  if (unsubEstadosInscripcion.value) {
    unsubEstadosInscripcion.value();
  }

  limpiarListenerInscripcionesDetalle();
  limpiarListenersConteoEntrenamientos();
});
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s ease;
}

.fade-enter-from {
  opacity: 0;
  transform: translateX(-10px);
}

.fade-leave-to {
  opacity: 0;
  transform: translateX(10px);
}

.fade-move {
  transition: transform 0.3s ease;
}
</style>
