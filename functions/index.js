const functions = require("firebase-functions");
const functionsV1 = require("firebase-functions/v1");
const { onCall } = require("firebase-functions/v2/https");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret, defineString } = require("firebase-functions/params");
const admin = require("firebase-admin");
const crypto = require("crypto");
const NOMINAS_INICIALES = require("./nominasCampeonatoInterno2.json");

admin.initializeApp();

const RESEND_API_KEY = defineSecret("RESEND_API_KEY");
const NOTIFICATIONS_FROM_EMAIL = defineString("NOTIFICATIONS_FROM_EMAIL", {
  default: "noreply@clubdeportivovikingas.cl"
});
const NOTIFICATIONS_FROM_NAME = defineString("NOTIFICATIONS_FROM_NAME", {
  default: "CD Vikingas"
});
const CONTACT_EMAIL_RECIPIENTS = defineString("CONTACT_EMAIL_RECIPIENTS", {
  default: "cdvikingas@gmail.com"
});

const SITE_URL = "https://www.clubdeportivovikingas.cl";
const ENTRENAMIENTOS_URL = `${SITE_URL}/entrenamientos`;
const LOGIN_JUGADORA_URL = `${SITE_URL}/login-jugadora`;

const normalizarCategoriaEquipo = (valor = "") => {
  const normalizado = valor
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "");

  if (["seriec", "seriec2026", "seriec2025"].includes(normalizado)) return "serieC";
  if (["ascenso", "escuela", "ambos"].includes(normalizado)) return normalizado;
  return valor;
};

const pertenecePorEquipo = (jugadora = {}, equipo = "") => {
  const equipoObjetivo = normalizarCategoriaEquipo(equipo);
  if (!equipoObjetivo) return false;

  if (equipoObjetivo === "ambos") {
    return true;
  }

  if (Array.isArray(jugadora.equipos)) {
    return jugadora.equipos.map(normalizarCategoriaEquipo).includes(equipoObjetivo);
  }

  const equipoJugadora = normalizarCategoriaEquipo(jugadora.equipo);
  if (equipoObjetivo === "ascenso") {
    return equipoJugadora === "ascenso" || equipoJugadora === "ambos";
  }
  if (equipoObjetivo === "escuela") {
    return equipoJugadora === "escuela" || equipoJugadora === "ambos";
  }
  if (equipoObjetivo === "serieC") {
    return equipoJugadora === "serieC";
  }

  return false;
};

const leerConfigCorreo = () => ({
  resendApiKey: process.env.RESEND_API_KEY || "",
  fromEmail: process.env.NOTIFICATIONS_FROM_EMAIL || NOTIFICATIONS_FROM_EMAIL.value() || "noreply@clubdeportivovikingas.cl",
  fromName: process.env.NOTIFICATIONS_FROM_NAME || NOTIFICATIONS_FROM_NAME.value() || "CD Vikingas"
});

const obtenerFechaEntrenamiento = (fecha) => {
  if (!fecha) return null;
  if (typeof fecha?.toDate === "function") return fecha.toDate();
  if (fecha?._seconds) return new Date(fecha._seconds * 1000);
  if (fecha?.seconds) return new Date(fecha.seconds * 1000);

  const date = new Date(fecha);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatearFechaEntrenamiento = (fecha) => {
  const date = obtenerFechaEntrenamiento(fecha);
  if (!date) return "Fecha por confirmar";

  return new Intl.DateTimeFormat("es-CL", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(date);
};

const escaparHtml = (valor = "") => valor
  .toString()
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/\"/g, "&quot;")
  .replace(/'/g, "&#39;");

const construirContenidoCorreo = (entrenamiento = {}, modo = "nuevo") => {
  const esRecordatorio = modo === "recordatorio";
  const nombre = (entrenamiento.nombre || "Nuevo entrenamiento").toString().trim();
  const tipo = (entrenamiento.tipo || "entrenamiento").toString().trim();
  const rival = (entrenamiento.rival || "").toString().trim();
  const lugar = (entrenamiento.lugar || "Lugar por confirmar").toString().trim();
  const hora = (entrenamiento.hora || "Horario por confirmar").toString().trim();
  const descripcion = (entrenamiento.descripcion || "").toString().trim();
  const fecha = formatearFechaEntrenamiento(entrenamiento.fecha);
  const encabezadoTipo = tipo === "partido" || tipo === "amistoso"
    ? `${tipo.charAt(0).toUpperCase()}${tipo.slice(1)}${rival ? ` vs ${rival}` : ""}`
    : `${tipo.charAt(0).toUpperCase()}${tipo.slice(1)}`;

  const subject = esRecordatorio
    ? `Recordatorio ${tipo}: ${nombre}`
    : `Nuevo ${tipo}: ${nombre}`;
  const text = [
    `Hola,`,
    "",
    esRecordatorio
      ? `Te recordamos este ${tipo} de CD Vikingas para que confirmes tu asistencia.`
      : `Se abrió un nuevo ${tipo} para anotarse en CD Vikingas.`,
    `Actividad: ${nombre}`,
    `Detalle: ${encabezadoTipo}`,
    `Fecha: ${fecha}`,
    `Hora: ${hora}`,
    `Lugar: ${lugar}`,
    descripcion ? `Descripción: ${descripcion}` : null,
    "",
    `Ingresa a ${LOGIN_JUGADORA_URL} para acceder y revisar tus entrenamientos.`,
    `Luego puedes entrar directo a ${ENTRENAMIENTOS_URL} para confirmar asistencia.`,
    "",
    "CD Vikingas"
  ].filter(Boolean).join("\n");

  const html = `
    <div style="background:#f7f4ec;padding:32px 16px;font-family:Arial,sans-serif;color:#1f2937;">
      <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e5dcc8;border-radius:20px;overflow:hidden;box-shadow:0 20px 45px rgba(15,23,42,0.08);">
        <div style="background:linear-gradient(135deg,#0f172a 0%,#0ea5a4 100%);padding:28px 32px;color:#ffffff;">
          <div style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;opacity:0.82;font-weight:700;">CD Vikingas</div>
          <h1 style="margin:12px 0 0;font-size:28px;line-height:1.1;">${esRecordatorio ? "Recordatorio de asistencia" : `Nuevo ${escaparHtml(tipo)} disponible`}</h1>
          <p style="margin:10px 0 0;font-size:15px;line-height:1.6;opacity:0.92;max-width:480px;">${esRecordatorio ? "Todavía estás a tiempo de revisar el evento y confirmar tu asistencia." : "Ya puedes ingresar y confirmar tu asistencia."}</p>
        </div>
        <div style="padding:28px 32px;">
          <div style="display:inline-block;padding:6px 12px;border-radius:999px;background:#f6e7b0;color:#6b4f12;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;">${escaparHtml(encabezadoTipo)}</div>
          <h2 style="margin:18px 0 12px;font-size:24px;line-height:1.2;color:#111827;">${escaparHtml(nombre)}</h2>
          <div style="margin:0 0 18px;padding:18px;border-radius:16px;background:#faf8f2;border:1px solid #eadfca;">
            <p style="margin:0 0 10px;font-size:15px;"><strong>Fecha:</strong> ${escaparHtml(fecha)}</p>
            <p style="margin:0 0 10px;font-size:15px;"><strong>Hora:</strong> ${escaparHtml(hora)}</p>
            <p style="margin:0;font-size:15px;"><strong>Lugar:</strong> ${escaparHtml(lugar)}</p>
          </div>
          ${descripcion ? `<p style="margin:0 0 22px;font-size:15px;line-height:1.7;color:#4b5563;">${escaparHtml(descripcion)}</p>` : ""}
          <div style="margin:24px 0;">
            <a href="${ENTRENAMIENTOS_URL}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:14px 22px;border-radius:999px;font-weight:700;">Ver entrenamientos</a>
          </div>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#6b7280;">Si todavía no has iniciado sesión, entra primero en <a href="${LOGIN_JUGADORA_URL}" style="color:#8a6a24;">Acceso Jugadoras</a> y luego confirma tu asistencia.</p>
        </div>
      </div>
    </div>
  `;

  return { subject, text, html };
};

const serializarErrorCorreo = (error) => {
  if (!error) return "Error desconocido";
  if (typeof error === "string") return error;
  if (error.message) return error.message;

  try {
    return JSON.stringify(error);
  } catch (jsonError) {
    return String(error);
  }
};

const obtenerDestinatariasEntrenamiento = async (equipo) => {
  const db = admin.firestore();
  const [registroSnapshot, loginSnapshot, accesoSnapshot] = await Promise.all([
    db.collection("jugadoraRegistro").get(),
    db.collection("jugadorasLogin").get(),
    db.collection("jugadoras").get()
  ]);

  const emailsLoginPorId = new Map(
    loginSnapshot.docs.map((docSnap) => [docSnap.id, (docSnap.data()?.email || "").toString().trim()])
  );
  const emailsAccesoPorId = new Map(
    accesoSnapshot.docs.map((docSnap) => [docSnap.id, (docSnap.data()?.email || "").toString().trim()])
  );
  const dedupe = new Set();

  return registroSnapshot.docs
    .map((docSnap) => {
      const data = docSnap.data() || {};
      const email = (data.email || emailsLoginPorId.get(docSnap.id) || emailsAccesoPorId.get(docSnap.id) || "")
        .toString()
        .trim()
        .toLowerCase();

      return {
        ...data,
        id: docSnap.id,
        email
      };
    })
    .filter((jugadora) => Boolean(jugadora.email) && pertenecePorEquipo(jugadora, equipo))
    .filter((jugadora) => {
      if (dedupe.has(jugadora.email)) return false;
      dedupe.add(jugadora.email);
      return true;
    });
};

const obtenerFechaInscripcionMs = (valor) => {
  if (typeof valor?.toMillis === "function") return valor.toMillis();
  if (Number.isFinite(valor?.seconds)) return valor.seconds * 1000;

  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? 0 : fecha.getTime();
};

const normalizarNombreJugadora = (nombre = "") => nombre
  .toString()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .trim()
  .toLowerCase()
  .replace(/\s+/g, " ");

const PRIORIDAD_ESTADO_INSCRIPCION = { confirmada: 3, baja: 2, pendiente: 1 };

const registrarEstadoInscripcionVigente = (estados, clave, inscripcion) => {
  if (!clave) return;

  const estado = (inscripcion.estado || "confirmada").toString().trim().toLowerCase();
  const fechaMs = obtenerFechaInscripcionMs(inscripcion.updatedAt || inscripcion.createdAt);
  const existente = estados.get(clave);
  const prioridadNueva = PRIORIDAD_ESTADO_INSCRIPCION[estado] || 0;
  const prioridadExistente = PRIORIDAD_ESTADO_INSCRIPCION[existente?.estado] || 0;

  if (
    !existente
    || fechaMs > existente.fechaMs
    || (fechaMs === existente.fechaMs && prioridadNueva > prioridadExistente)
  ) {
    estados.set(clave, { estado, fechaMs });
  }
};

const obtenerDestinatariasSinInscripcion = async (entrenamientoId, destinatarias = []) => {
  if (destinatarias.length === 0) return [];

  const inscripcionesSnapshot = await admin.firestore()
    .collection("inscripcionesEntrenamientos")
    .where("entrenamientoId", "==", entrenamientoId)
    .get();
  const estadosPorId = new Map();
  const estadosSinIdPorNombre = new Map();

  inscripcionesSnapshot.docs.forEach((docSnap) => {
    const inscripcion = docSnap.data() || {};
    const jugadoraId = (inscripcion.jugadoraId || "").toString().trim();
    const nombre = normalizarNombreJugadora(
      inscripcion.jugadoraNombre || `${inscripcion.nombre || ""} ${inscripcion.apellido || ""}`
    );

    if (jugadoraId) {
      registrarEstadoInscripcionVigente(estadosPorId, jugadoraId, inscripcion);
    } else {
      registrarEstadoInscripcionVigente(estadosSinIdPorNombre, nombre, inscripcion);
    }
  });

  return destinatarias.filter((jugadora) => {
    const id = (jugadora.uid || jugadora.id || "").toString().trim();
    const nombre = normalizarNombreJugadora(`${jugadora.nombre || ""} ${jugadora.apellido || ""}`);
    const estado = estadosPorId.get(id) || estadosSinIdPorNombre.get(nombre);
    return !estado || !["confirmada", "baja"].includes(estado.estado);
  });
};

const MAX_DESTINATARIAS_POR_ENVIO = 100;

const chunkArray = (items = [], chunkSize = MAX_DESTINATARIAS_POR_ENVIO) => {
  const chunks = [];

  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize));
  }

  return chunks;
};

const enviarCorreoResendBatch = async ({ destinatarias = [], subject, text, html, replyTo = "" }) => {
  const { resendApiKey, fromEmail, fromName } = leerConfigCorreo();

  if (!resendApiKey || !fromEmail) {
    return {
      ok: false,
      skipped: true,
      error: "Falta configurar RESEND_API_KEY o NOTIFICATIONS_FROM_EMAIL"
    };
  }

  const payload = destinatarias.map((destinataria) => ({
    from: `${fromName} <${fromEmail}>`,
    to: [destinataria],
    ...(replyTo ? { reply_to: replyTo } : {}),
    subject,
    text,
    html
  }));

  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    return {
      ok: false,
      skipped: false,
      error: errorText || `HTTP ${response.status}`
    };
  }

  return { ok: true, skipped: false };
};

const esAdminOCoach = async (uid) => {
  if (!uid) return false;

  const userSnap = await admin.firestore().collection("users").doc(uid).get();
  if (!userSnap.exists) return false;

  const role = (userSnap.data()?.rol || "").toString().trim().toLowerCase();
  return role === "admin" || role === "coach";
};

const resolverUidAutenticado = async (data, context) => {
  if (context.auth?.uid) {
    return context.auth.uid;
  }

  const idToken = (data?.idToken || "").toString().trim();
  if (!idToken) {
    return "";
  }

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    return decoded?.uid || "";
  } catch (error) {
    functions.logger.warn("resolverUidAutenticado invalid token", {
      error: serializarErrorCorreo(error)
    });
    return "";
  }
};

const extraerBearerToken = (req) => {
  const header = (req?.headers?.authorization || req?.headers?.Authorization || "").toString().trim();
  if (!header.toLowerCase().startsWith("bearer ")) {
    return "";
  }

  return header.slice(7).trim();
};

const responderJson = (res, status, payload) => {
  res.status(status).json(payload);
};

const aplicarCors = (req, res) => {
  const origin = req.headers.origin || "*";
  res.set("Access-Control-Allow-Origin", origin);
  res.set("Vary", "Origin");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
};

const persistirEstadoCorreo = async (entrenamientoRef, estadoBase = {}) => {
  const estadoPersistido = {
    ...estadoBase,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  if (estadoBase.sentCount > 0) {
    estadoPersistido.sentAt = admin.firestore.FieldValue.serverTimestamp();
  }

  await entrenamientoRef.set({
    emailNotification: estadoPersistido
  }, { merge: true });

  return {
    ...estadoBase,
    updatedAt: new Date().toISOString(),
    ...(estadoBase.sentCount > 0 ? { sentAt: new Date().toISOString() } : {})
  };
};

const procesarCorreoEntrenamiento = async ({
  entrenamientoId,
  entrenamiento = {},
  forzarEnvio = false,
  modo = "nuevo",
  origen = "automatico",
  solicitadoPorUid = null
}) => {
  const db = admin.firestore();
  const entrenamientoRef = db.collection("entrenamientos").doc(entrenamientoId);

  if (!forzarEnvio && entrenamiento.enviarCorreoJugadoras === false) {
    return persistirEstadoCorreo(entrenamientoRef, {
      status: "disabled",
      enabled: false,
      recipientsCount: 0,
      sentCount: 0,
      errors: [],
      mode: modo,
      source: origen
    });
  }

  const { resendApiKey, fromEmail } = leerConfigCorreo();
  if (!resendApiKey || !fromEmail) {
    functions.logger.warn("processTrainingEmail skipped: missing email config", { entrenamientoId, modo, origen });
    return persistirEstadoCorreo(entrenamientoRef, {
      status: "skipped_missing_config",
      enabled: true,
      recipientsCount: 0,
      sentCount: 0,
      errors: [],
      error: "Falta configurar RESEND_API_KEY o NOTIFICATIONS_FROM_EMAIL",
      mode: modo,
      source: origen,
      ...(solicitadoPorUid ? { requestedByUid: solicitadoPorUid } : {})
    });
  }

  const destinatariasDelEquipo = await obtenerDestinatariasEntrenamiento(entrenamiento.equipo);
  if (destinatariasDelEquipo.length === 0) {
    return persistirEstadoCorreo(entrenamientoRef, {
      status: "no_recipients",
      enabled: true,
      recipientsCount: 0,
      sentCount: 0,
      errors: [],
      mode: modo,
      source: origen,
      ...(solicitadoPorUid ? { requestedByUid: solicitadoPorUid } : {})
    });
  }

  const destinatarias = await obtenerDestinatariasSinInscripcion(entrenamientoId, destinatariasDelEquipo);
  if (destinatarias.length === 0) {
    return persistirEstadoCorreo(entrenamientoRef, {
      status: "no_pending_recipients",
      enabled: true,
      recipientsCount: 0,
      sentCount: 0,
      excludedCount: destinatariasDelEquipo.length,
      errors: [],
      mode: modo,
      source: origen,
      ...(solicitadoPorUid ? { requestedByUid: solicitadoPorUid } : {})
    });
  }

  const contenido = construirContenidoCorreo(entrenamiento, modo);
  const lotesDestinatarias = chunkArray(destinatarias.map((jugadora) => jugadora.email));
  const resultados = [];

  for (const lote of lotesDestinatarias) {
    const resultado = await enviarCorreoResendBatch({
      destinatarias: lote,
      ...contenido
    });

    resultados.push({ lote, resultado });
  }

  let enviados = 0;
  const errores = [];

  resultados.forEach(({ lote, resultado }) => {
    if (resultado?.ok) {
      enviados += lote.length;
      return;
    }

    const error = serializarErrorCorreo(resultado?.error);

    lote.forEach((destinataria) => {
      errores.push({ destinataria, error: error.toString().slice(0, 500) });
    });
  });

  const estado = await persistirEstadoCorreo(entrenamientoRef, {
    status: errores.length === 0 ? "sent" : (enviados > 0 ? "partial" : "failed"),
    enabled: true,
    recipientsCount: destinatarias.length,
    sentCount: enviados,
    errors: errores.slice(0, 10),
    mode: modo,
    source: origen,
    ...(solicitadoPorUid ? { requestedByUid: solicitadoPorUid } : {})
  });

  functions.logger.info("processTrainingEmail result", {
    entrenamientoId,
    recipients: destinatarias.length,
    sent: enviados,
    failed: errores.length,
    mode: modo,
    source: origen
  });

  return estado;
};

exports.notifyTrainingByEmail = functionsV1.runWith({
  secrets: ["RESEND_API_KEY"]
}).firestore.document("entrenamientos/{entrenamientoId}").onCreate(async (snapshot, context) => {
  const entrenamiento = snapshot.data() || {};
  try {
    await procesarCorreoEntrenamiento({
      entrenamientoId: context.params.entrenamientoId,
      entrenamiento,
      modo: "nuevo",
      origen: "automatico"
    });
  } catch (error) {
    functions.logger.error("notifyTrainingByEmail error", {
      entrenamientoId: context.params.entrenamientoId,
      error
    });
  }

  return null;
});

exports.notifyTrainingReminderByEmail = functionsV1.runWith({
  secrets: ["RESEND_API_KEY"]
}).firestore.document("entrenamientos/{entrenamientoId}").onUpdate(async (change, context) => {
  const before = change.before.data() || {};
  const after = change.after.data() || {};

  const beforeRequestId = (before.emailReminderRequest?.requestId || "").toString().trim();
  const afterRequestId = (after.emailReminderRequest?.requestId || "").toString().trim();

  if (!afterRequestId || afterRequestId === beforeRequestId) {
    return null;
  }

  try {
    await procesarCorreoEntrenamiento({
      entrenamientoId: context.params.entrenamientoId,
      entrenamiento: after,
      forzarEnvio: true,
      modo: "recordatorio",
      origen: "manual_trigger",
      solicitadoPorUid: (after.emailReminderRequest?.requestedByUid || "").toString().trim() || null
    });
  } catch (error) {
    functions.logger.error("notifyTrainingReminderByEmail error", {
      entrenamientoId: context.params.entrenamientoId,
      error
    });
  }

  return null;
});

exports.resendTrainingEmailReminder = functionsV1.runWith({
  secrets: ["RESEND_API_KEY"]
}).https.onRequest(async (req, res) => {
  aplicarCors(req, res);

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }

  if (req.method !== "POST") {
    responderJson(res, 405, { error: "Metodo no permitido." });
    return;
  }

  const bearerToken = extraerBearerToken(req);
  const body = req.body || {};
  const entrenamientoId = (body?.entrenamientoId || body?.data?.entrenamientoId || "").toString().trim();

  let uid = "";

  if (bearerToken) {
    try {
      const decoded = await admin.auth().verifyIdToken(bearerToken);
      uid = decoded?.uid || "";
    } catch (error) {
      functions.logger.warn("resendTrainingEmailReminder invalid bearer token", {
        error: serializarErrorCorreo(error)
      });
    }
  }

  if (!uid) {
    responderJson(res, 401, { error: "Debes iniciar sesión para reenviar el correo." });
    return;
  }

  const autorizado = await esAdminOCoach(uid);
  if (!autorizado) {
    responderJson(res, 403, { error: "No tienes permisos para reenviar este correo." });
    return;
  }

  if (!entrenamientoId) {
    responderJson(res, 400, { error: "Debes indicar el entrenamiento a reenviar." });
    return;
  }

  const entrenamientoRef = admin.firestore().collection("entrenamientos").doc(entrenamientoId);
  const entrenamientoSnap = await entrenamientoRef.get();

  if (!entrenamientoSnap.exists) {
    responderJson(res, 404, { error: "No se encontró el entrenamiento solicitado." });
    return;
  }

  try {
    const emailNotification = await procesarCorreoEntrenamiento({
      entrenamientoId,
      entrenamiento: entrenamientoSnap.data() || {},
      forzarEnvio: true,
      modo: "recordatorio",
      origen: "manual",
      solicitadoPorUid: uid
    });

    responderJson(res, 200, {
      success: emailNotification.status === "sent" || emailNotification.status === "partial",
      emailNotification
    });
  } catch (error) {
    functions.logger.error("resendTrainingEmailReminder error", {
      entrenamientoId,
      requestedBy: uid,
      error
    });

    responderJson(res, 500, {
      error: "No se pudo reenviar el correo recordatorio.",
      detail: serializarErrorCorreo(error)
    });
  }
});

const normalizarContacto = (valor, maximo) => (valor || "")
  .toString()
  .trim()
  .slice(0, maximo);

exports.submitContactMessage = onCall({ secrets: [RESEND_API_KEY] }, async (request) => {
  const payload = request.data?.data || request.data || {};
  const nombre = normalizarContacto(payload.nombre, 80);
  const apellido = normalizarContacto(payload.apellido, 80);
  const whatsapp = normalizarContacto(payload.whatsapp, 40);
  const redesSociales = normalizarContacto(payload.redesSociales, 160);
  const email = normalizarContacto(payload.email, 160).toLowerCase();
  const motivo = normalizarContacto(payload.motivo, 60);
  const mensaje = normalizarContacto(payload.mensaje, 1200);
  const honeypot = normalizarContacto(payload.website, 80);

  if (honeypot) {
    return { success: true };
  }

  if (!nombre || !apellido || !whatsapp || !motivo || !mensaje) {
    throw new functions.https.HttpsError("invalid-argument", "Completa los campos obligatorios.");
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new functions.https.HttpsError("invalid-argument", "El correo no parece válido.");
  }

  const contacto = {
    nombre,
    apellido,
    whatsapp,
    redesSociales,
    email,
    motivo,
    mensaje,
    estado: "pendiente",
    origen: "web_contacto",
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  };

  const contactoRef = await admin.firestore().collection("mensajesContacto").add(contacto);
  const destinatarias = (CONTACT_EMAIL_RECIPIENTS.value() || "cdvikingas@gmail.com")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const nombreCompleto = `${nombre} ${apellido}`;
  const subject = `Nuevo contacto web: ${nombreCompleto}`;
  const text = [
    "Nuevo mensaje recibido desde el sitio de CD Vikingas.",
    "",
    `Nombre: ${nombreCompleto}`,
    `WhatsApp: ${whatsapp}`,
    `Correo: ${email || "No informado"}`,
    `Redes sociales: ${redesSociales || "No informadas"}`,
    `Motivo: ${motivo}`,
    "",
    "Mensaje:",
    mensaje
  ].join("\n");
  const html = `
    <div style="font-family:Arial,sans-serif;color:#17201f;line-height:1.6;">
      <h2 style="color:#087f72;">Nuevo contacto desde la web</h2>
      <p><strong>${escaparHtml(nombreCompleto)}</strong> quiere comunicarse con Vikingas.</p>
      <p><strong>WhatsApp:</strong> ${escaparHtml(whatsapp)}<br>
      <strong>Correo:</strong> ${escaparHtml(email || "No informado")}<br>
      <strong>Redes:</strong> ${escaparHtml(redesSociales || "No informadas")}<br>
      <strong>Motivo:</strong> ${escaparHtml(motivo)}</p>
      <div style="padding:16px;background:#f3f8f7;border-radius:12px;white-space:pre-wrap;">${escaparHtml(mensaje)}</div>
      <p style="color:#66706e;font-size:13px;">Mensaje guardado con ID: ${escaparHtml(contactoRef.id)}</p>
    </div>
  `;

  try {
    const resultadoCorreo = await enviarCorreoResendBatch({
      destinatarias,
      subject,
      text,
      html,
      replyTo: email
    });

    await contactoRef.update({
      emailNotification: resultadoCorreo.ok ? "sent" : "failed",
      emailNotificationError: resultadoCorreo.ok ? null : resultadoCorreo.error || "No enviado",
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  } catch (error) {
    functions.logger.error("submitContactMessage email error", {
      contactoId: contactoRef.id,
      error: serializarErrorCorreo(error)
    });
  }

  return { success: true, id: contactoRef.id };
});

const VK_AWARD_SURVEY_ID = "campeonato-interno-2026-nominas-v1";
const vkAwardSurveyRef = () => admin.firestore().collection("encuestasJugadoraVK").doc(VK_AWARD_SURVEY_ID);

const obtenerRolEncuestaVK = async (uid) => {
  const userSnap = await admin.firestore().collection("users").doc(uid).get();
  return (userSnap.data()?.rol || "").toString().trim().toLowerCase();
};

const obtenerCandidatasEncuestaVK = async () => {
  const candidatasPorId = new Map();
  Object.values(NOMINAS_INICIALES).flat().forEach((nombreOriginal) => {
    const nombre = (nombreOriginal || "").toString().trim().replace(/\s*\(C\)$/i, "").trim();
    if (!nombre) return;

    const clave = nombre
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .toLowerCase();
    const id = crypto.createHash("sha256").update(clave).digest("hex");
    if (!candidatasPorId.has(id)) candidatasPorId.set(id, { id, nombre });
  });

  return [...candidatasPorId.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
};

const resumirResultadosEncuestaVK = (candidatas, votos = {}) => {
  const resultados = candidatas.map((candidata) => ({
    ...candidata,
    votos: Number(votos[candidata.id]) || 0
  })).sort((a, b) => b.votos - a.votos || a.nombre.localeCompare(b.nombre, "es"));

  return {
    candidatas: resultados,
    totalVotos: resultados.reduce((total, candidata) => total + candidata.votos, 0)
  };
};

exports.manageVkAwardSurvey = onCall(async (request) => {
  const uid = await resolverUidAutenticado(request.data, { auth: request.auth });
  if (!uid) {
    throw new functions.https.HttpsError("unauthenticated", "Inicia sesión para acceder a la encuesta.");
  }

  const db = admin.firestore();
  const surveyRef = vkAwardSurveyRef();
  const accion = request.data?.accion;
  const rol = await obtenerRolEncuestaVK(uid);
  const esAdmin = rol === "admin";

  if (accion === "estado") {
    const [surveySnap, registroSnap, estadoJugadoraSnap, loginSnap] = await Promise.all([
      surveyRef.get(),
      db.collection("jugadoraRegistro").doc(uid).get(),
      db.collection("jugadoras").doc(uid).get(),
      db.collection("jugadorasLogin").doc(uid).get()
    ]);
    const estadoAcceso = estadoJugadoraSnap.data()?.estado || loginSnap.data()?.estado || "";
    const esJugadoraAprobada = registroSnap.exists && estadoAcceso === "aprobada";

    if (!esAdmin && !esJugadoraAprobada) {
      throw new functions.https.HttpsError("permission-denied", "Esta encuesta está disponible para jugadoras y administración.");
    }

    const candidatasActuales = await obtenerCandidatasEncuestaVK();
    let surveyData = surveySnap.data() || {};
    if (!surveySnap.exists) {
      await surveyRef.create({
        candidatas: candidatasActuales,
        votos: {},
        finalizada: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      }).catch((error) => {
        if (error.code !== 6 && error.code !== "already-exists") throw error;
      });
      const inicializada = await surveyRef.get();
      surveyData = inicializada.data() || {};
    }

    let candidatas = Array.isArray(surveyData.candidatas) ? surveyData.candidatas : candidatasActuales;
    if (surveyData.finalizada !== true) {
      const candidatasRegistradas = new Set(candidatas.map((candidata) => candidata.id));
      const candidatasNuevas = candidatasActuales.filter((candidata) => !candidatasRegistradas.has(candidata.id));
      if (candidatasNuevas.length > 0) {
        candidatas = [...candidatas, ...candidatasNuevas]
          .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
        await surveyRef.update({
          candidatas,
          updatedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        surveyData = { ...surveyData, candidatas };
      }
    }
    const ballotId = crypto.createHash("sha256").update(`${VK_AWARD_SURVEY_ID}:${uid}`).digest("hex");
    const ballotSnap = !esAdmin
      ? await surveyRef.collection("votosEmitidos").doc(ballotId).get()
      : null;
    const encuestaFinalizada = surveyData.finalizada === true;
    const resultados = encuestaFinalizada || esAdmin
      ? resumirResultadosEncuestaVK(candidatas, surveyData.votos || {})
      : null;

    return {
      candidatas,
      finalizada: encuestaFinalizada,
      hasVoted: Boolean(ballotSnap?.exists),
      resultados
    };
  }

  if (accion === "votar") {
    if (esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "Las cuentas de administración no pueden votar.");
    }

    const [registroSnap, estadoJugadoraSnap, loginSnap, surveySnap] = await Promise.all([
      db.collection("jugadoraRegistro").doc(uid).get(),
      db.collection("jugadoras").doc(uid).get(),
      db.collection("jugadorasLogin").doc(uid).get(),
      surveyRef.get()
    ]);
    const estadoAcceso = estadoJugadoraSnap.data()?.estado || loginSnap.data()?.estado || "";
    if (!registroSnap.exists || estadoAcceso !== "aprobada") {
      throw new functions.https.HttpsError("permission-denied", "Solo las jugadoras con acceso aprobado pueden votar.");
    }

    const surveyData = surveySnap.data() || {};
    if (surveyData.finalizada === true) {
      throw new functions.https.HttpsError("failed-precondition", "La votación ya finalizó.");
    }

    const candidataId = (request.data?.candidataId || "").toString();
    const candidatas = Array.isArray(surveyData.candidatas) ? surveyData.candidatas : [];
    if (!candidatas.some((candidata) => candidata.id === candidataId)) {
      throw new functions.https.HttpsError("invalid-argument", "Selecciona una candidata válida.");
    }

    const ballotId = crypto.createHash("sha256").update(`${VK_AWARD_SURVEY_ID}:${uid}`).digest("hex");
    const ballotRef = surveyRef.collection("votosEmitidos").doc(ballotId);
    await db.runTransaction(async (transaction) => {
      const [currentSurveySnap, currentBallotSnap] = await Promise.all([
        transaction.get(surveyRef),
        transaction.get(ballotRef)
      ]);
      if (currentBallotSnap.exists) {
        throw new functions.https.HttpsError("already-exists", "Ya se registró un voto para esta cuenta.");
      }
      if (currentSurveySnap.data()?.finalizada === true) {
        throw new functions.https.HttpsError("failed-precondition", "La votación ya finalizó.");
      }

      const votos = currentSurveySnap.data()?.votos || {};
      transaction.set(surveyRef, {
        votos: { ...votos, [candidataId]: (Number(votos[candidataId]) || 0) + 1 },
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      transaction.create(ballotRef, { emitido: true });
    });

    return { success: true };
  }

  if (accion === "finalizar") {
    if (!esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "Solo administración puede finalizar la encuesta.");
    }

    await db.runTransaction(async (transaction) => {
      const surveySnap = await transaction.get(surveyRef);
      if (!surveySnap.exists) {
        throw new functions.https.HttpsError("failed-precondition", "La encuesta no está inicializada.");
      }
      if (surveySnap.data()?.finalizada === true) return;
      transaction.update(surveyRef, {
        finalizada: true,
        finalizedAt: admin.firestore.FieldValue.serverTimestamp(),
        finalizedBy: uid
      });
    });

    return { success: true };
  }

  throw new functions.https.HttpsError("invalid-argument", "Acción de encuesta no válida.");
});

const EQUIPOS_ENCUESTA_CLUB = ["ascenso", "serieC", "escuela", "todos"];
const TIPOS_ENCUESTA_CLUB = ["elecciones", "personalizada"];
const CATEGORIAS_CANDIDATAS_ENCUESTA = ["todas", "ascenso", "serieC", "escuela"];
const NOMBRES_EXCLUIDOS_CANDIDATAS_ENCUESTA = new Set(["yesi gallardo", "yesennia gallardo"]);
const MAXIMO_VOTOS_POR_CONSULTA = 200;
const encuestaClubRef = (encuestaId) =>
  admin.firestore().collection("encuestasClub").doc(encuestaId);

const normalizarEquipoEncuesta = (equipo = "") =>
  normalizarCategoriaEquipo((equipo || "").toString().replace(/[\s_-]+/g, ""));

const obtenerEquiposJugadoraEncuesta = (perfil = {}) => {
  const equiposOriginales = Array.isArray(perfil.equipos) && perfil.equipos.length
    ? perfil.equipos
    : [perfil.equipo];
  const equipos = new Set(
    equiposOriginales.map(normalizarEquipoEncuesta)
      .filter((equipo) => ["ascenso", "serieC", "escuela", "ambos"].includes(equipo))
  );
  if (equipos.has("ambos")) {
    equipos.delete("ambos");
    equipos.add("ascenso");
    equipos.add("escuela");
  }
  return [...equipos];
};

const obtenerJugadoraEncuesta = async (uid) => {
  const db = admin.firestore();
  const [registroSnap, estadoSnap, loginSnap] = await Promise.all([
    db.collection("jugadoraRegistro").doc(uid).get(),
    db.collection("jugadoras").doc(uid).get(),
    db.collection("jugadorasLogin").doc(uid).get()
  ]);
  const estado = (estadoSnap.data()?.estado || loginSnap.data()?.estado || "").toString().trim().toLowerCase();
  if (!registroSnap.exists || estado !== "aprobada") {
    throw new functions.https.HttpsError(
      "permission-denied",
      "Solo las jugadoras con acceso aprobado pueden participar en estas encuestas."
    );
  }

  const perfil = registroSnap.data() || {};
  const perfilAcceso = estadoSnap.data() || {};
  const equipos = obtenerEquiposJugadoraEncuesta(perfil);
  if (equipos.length === 0) {
    throw new functions.https.HttpsError(
      "failed-precondition",
      "Completa tu perfil de equipo antes de participar en una encuesta."
    );
  }

  const nombre = [perfil.nombre || perfilAcceso.nombre, perfil.apellido || perfilAcceso.apellido]
    .map((parte) => (parte || "").toString().trim())
    .filter(Boolean)
    .join(" ");

  return {
    nombre: nombre || "Jugadora",
    equipos,
    equiposLabel: equipos.map((equipo) => equipo === "serieC"
      ? "Serie C"
      : equipo.charAt(0).toUpperCase() + equipo.slice(1)).join(", ")
  };
};

const obtenerCandidatasEncuestaClub = async (equipoCandidatas) => {
  const candidatasSnap = await admin.firestore().collection("jugadoraRegistro").get();
  return candidatasSnap.docs
    .map((candidataSnap) => {
      const perfil = candidataSnap.data() || {};
      const nombre = [perfil.nombre, perfil.apellido]
        .map((parte) => (parte || "").toString().trim())
        .filter(Boolean)
        .join(" ");
      return { perfil, nombre };
    })
    .filter(({ perfil, nombre }) => {
      const nombreNormalizado = nombre
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
      return nombre
        && !NOMBRES_EXCLUIDOS_CANDIDATAS_ENCUESTA.has(nombreNormalizado)
        && (equipoCandidatas === "todas"
          || obtenerEquiposJugadoraEncuesta(perfil).includes(equipoCandidatas));
    })
    .map(({ nombre }) => ({
      id: crypto.randomBytes(12).toString("hex"),
      texto: nombre
    }))
    .sort((a, b) => a.texto.localeCompare(b.texto, "es"));
};

const encuestaDisponibleParaEquipos = (encuesta, equipos) =>
  encuesta.equipoDestino === "todos" || equipos.includes(encuesta.equipoDestino);

const obtenerEstadoEncuestaClub = (snap) => {
  const encuesta = snap.data() || {};
  const opciones = Array.isArray(encuesta.opciones) ? encuesta.opciones : [];
  const conteos = encuesta.conteosVotos || {};

  return {
    id: snap.id,
    titulo: encuesta.titulo || "",
    descripcion: encuesta.descripcion || "",
    tipoEncuesta: encuesta.tipoEncuesta || "personalizada",
    equipoCandidatas: encuesta.equipoCandidatas || "todas",
    equipoDestino: encuesta.equipoDestino || "todos",
    estado: encuesta.estado === "cerrada" ? "cerrada" : "abierta",
    creadaEn: encuesta.creadaEn || null,
    totalVotos: Number(encuesta.totalVotos) || 0,
    resultados: opciones.map((opcion) => ({
      id: opcion.id,
      texto: opcion.texto,
      votos: Number(conteos[opcion.id]) || 0
    }))
  };
};

exports.manageClubSurveys = onCall(async (request) => {
  const uid = await resolverUidAutenticado(request.data, { auth: request.auth });
  if (!uid) {
    throw new functions.https.HttpsError("unauthenticated", "Inicia sesión para acceder a las encuestas.");
  }

  const accion = request.data?.accion;
  const rol = await obtenerRolEncuestaVK(uid);
  const esAdmin = rol === "admin";
  const db = admin.firestore();

  if (accion === "listar-admin") {
    if (!esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "Solo administración puede consultar los resultados.");
    }

    const encuestasSnap = await db.collection("encuestasClub")
      .orderBy("creadaEn", "desc")
      .get();
    return encuestasSnap.docs.map(obtenerEstadoEncuestaClub);
  }

  if (accion === "detalle-admin") {
    if (!esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "Solo administración puede consultar quién votó.");
    }

    const encuestaId = (request.data?.encuestaId || "").toString();
    if (!encuestaId || encuestaId.includes("/")) {
      throw new functions.https.HttpsError("invalid-argument", "Selecciona una encuesta válida.");
    }
    const encuestaRef = encuestaClubRef(encuestaId);
    const encuestaSnap = await encuestaRef.get();
    if (!encuestaSnap.exists) {
      throw new functions.https.HttpsError("not-found", "La encuesta ya no existe.");
    }

    let votosQuery = encuestaRef.collection("votos")
      .orderBy("votadoEn", "asc")
      .orderBy(admin.firestore.FieldPath.documentId(), "asc");
    const cursor = request.data?.cursor;
    if (Number.isInteger(cursor?.seconds) && Number.isInteger(cursor?.nanoseconds) && cursor.id) {
      votosQuery = votosQuery.startAfter(
        new admin.firestore.Timestamp(cursor.seconds, cursor.nanoseconds),
        cursor.id.toString()
      );
    }
    const votosSnap = await votosQuery.limit(MAXIMO_VOTOS_POR_CONSULTA).get();
    const opciones = Array.isArray(encuestaSnap.data()?.opciones) ? encuestaSnap.data().opciones : [];
    const votantes = votosSnap.docs.map((votoSnap) => {
      const voto = votoSnap.data() || {};
      const opcion = opciones.find((item) => item.id === voto.opcionId);
      const votadoEn = voto.votadoEn;
      return {
        id: votoSnap.id,
        nombre: voto.nombre || "Jugadora",
        equipos: voto.equiposLabel || "",
        opcion: opcion?.texto || "Opción no disponible",
        cursor: votadoEn ? {
          seconds: votadoEn.seconds,
          nanoseconds: votadoEn.nanoseconds,
          id: votoSnap.id
        } : null
      };
    });

    return {
      votantes,
      siguienteCursor: votantes[votantes.length - 1]?.cursor || cursor || null,
      hayMasVotos: votosSnap.docs.length === MAXIMO_VOTOS_POR_CONSULTA
    };
  }

  if (accion === "listar-jugadora") {
    if (esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "La administración no puede acceder a la vista de votación.");
    }
    const jugadora = await obtenerJugadoraEncuesta(uid);
    const encuestasSnap = await db.collection("encuestasClub")
      .where("estado", "==", "abierta")
      .get();
    const encuestasDisponibles = encuestasSnap.docs.filter((encuestaSnap) =>
      encuestaDisponibleParaEquipos(encuestaSnap.data() || {}, jugadora.equipos)
    );

    return Promise.all(encuestasDisponibles.map(async (encuestaSnap) => {
      const votoSnap = await encuestaSnap.ref.collection("votos").doc(uid).get();
      const encuesta = encuestaSnap.data() || {};
      return {
        id: encuestaSnap.id,
        titulo: encuesta.titulo || "",
        descripcion: encuesta.descripcion || "",
        tipoEncuesta: encuesta.tipoEncuesta || "personalizada",
        equipoCandidatas: encuesta.equipoCandidatas || "todas",
        equipoDestino: encuesta.equipoDestino || "todos",
        opciones: Array.isArray(encuesta.opciones) ? encuesta.opciones : [],
        hasVoted: votoSnap.exists
      };
    }));
  }

  if (accion === "crear") {
    if (!esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "Solo administración puede crear encuestas.");
    }

    const titulo = (request.data?.titulo || "").toString().trim();
    const descripcion = (request.data?.descripcion || "").toString().trim();
    const tipoEncuesta = (request.data?.tipoEncuesta || "").toString();
    const equipoDestino = (request.data?.equipoDestino || "").toString();
    const opcionesRecibidas = request.data?.opciones;
    if (!titulo || titulo.length > 120) {
      throw new functions.https.HttpsError("invalid-argument", "El título debe tener entre 1 y 120 caracteres.");
    }
    if (descripcion.length > 500) {
      throw new functions.https.HttpsError("invalid-argument", "La descripción no puede superar los 500 caracteres.");
    }
    if (!EQUIPOS_ENCUESTA_CLUB.includes(equipoDestino)) {
      throw new functions.https.HttpsError("invalid-argument", "Selecciona un equipo destino válido.");
    }
    if (!TIPOS_ENCUESTA_CLUB.includes(tipoEncuesta)) {
      throw new functions.https.HttpsError("invalid-argument", "Selecciona un tipo de encuesta válido.");
    }

    let equipoCandidatas = null;
    let opciones = [];
    if (tipoEncuesta === "elecciones") {
      equipoCandidatas = (request.data?.equipoCandidatas || "").toString();
      if (!CATEGORIAS_CANDIDATAS_ENCUESTA.includes(equipoCandidatas)) {
        throw new functions.https.HttpsError("invalid-argument", "Selecciona una categoría de candidatas válida.");
      }
      opciones = await obtenerCandidatasEncuestaClub(equipoCandidatas);
      if (opciones.length < 2) {
        throw new functions.https.HttpsError(
          "failed-precondition",
          "Se necesitan al menos dos jugadoras registradas en la categoría seleccionada."
        );
      }
    } else {
      if (!Array.isArray(opcionesRecibidas) || opcionesRecibidas.length < 2 || opcionesRecibidas.length > 10) {
        throw new functions.https.HttpsError("invalid-argument", "La encuesta personalizada debe tener entre 2 y 10 opciones.");
      }
      const opcionesLimpias = opcionesRecibidas.map((opcion) =>
        typeof opcion === "string" ? opcion.trim() : ""
      );
      if (opcionesLimpias.some((opcion) => !opcion || opcion.length > 80)) {
        throw new functions.https.HttpsError("invalid-argument", "Cada opción debe tener entre 1 y 80 caracteres.");
      }
      const opcionesUnicas = new Set(opcionesLimpias.map((opcion) =>
        opcion.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      ));
      if (opcionesUnicas.size !== opcionesLimpias.length) {
        throw new functions.https.HttpsError("invalid-argument", "Las opciones de la encuesta no pueden repetirse.");
      }
      opciones = opcionesLimpias.map((texto) => ({
        id: crypto.randomBytes(12).toString("hex"),
        texto
      }));
    }

    const encuestaRef = db.collection("encuestasClub").doc();
    await encuestaRef.create({
      titulo,
      descripcion,
      tipoEncuesta,
      equipoCandidatas,
      equipoDestino,
      opciones,
      conteosVotos: Object.fromEntries(opciones.map((opcion) => [opcion.id, 0])),
      totalVotos: 0,
      estado: "abierta",
      creadaPor: uid,
      creadaEn: admin.firestore.FieldValue.serverTimestamp(),
      actualizadaEn: admin.firestore.FieldValue.serverTimestamp()
    });
    return { id: encuestaRef.id };
  }

  if (accion === "votar") {
    if (esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "Las cuentas de administración no pueden votar.");
    }
    const jugadora = await obtenerJugadoraEncuesta(uid);
    const encuestaId = (request.data?.encuestaId || "").toString();
    const opcionId = (request.data?.opcionId || "").toString();
    if (!encuestaId || encuestaId.includes("/")) {
      throw new functions.https.HttpsError("invalid-argument", "Selecciona una encuesta válida.");
    }
    const encuestaRef = encuestaClubRef(encuestaId);
    const votoRef = encuestaRef.collection("votos").doc(uid);

    await db.runTransaction(async (transaction) => {
      const [encuestaSnap, votoSnap] = await Promise.all([
        transaction.get(encuestaRef),
        transaction.get(votoRef)
      ]);
      if (!encuestaSnap.exists) {
        throw new functions.https.HttpsError("not-found", "La encuesta ya no está disponible.");
      }
      const encuesta = encuestaSnap.data() || {};
      if (encuesta.estado !== "abierta") {
        throw new functions.https.HttpsError("failed-precondition", "La encuesta ya está cerrada.");
      }
      if (!encuestaDisponibleParaEquipos(encuesta, jugadora.equipos)) {
        throw new functions.https.HttpsError("permission-denied", "Esta encuesta no está dirigida a tu equipo.");
      }
      if (!Array.isArray(encuesta.opciones) || !encuesta.opciones.some((opcion) => opcion.id === opcionId)) {
        throw new functions.https.HttpsError("invalid-argument", "Selecciona una opción válida.");
      }
      if (votoSnap.exists) {
        throw new functions.https.HttpsError("already-exists", "Ya registraste tu voto en esta encuesta.");
      }

      const conteosVotos = encuesta.conteosVotos || {};
      transaction.create(votoRef, {
        nombre: jugadora.nombre,
        equipos: jugadora.equipos,
        equiposLabel: jugadora.equiposLabel,
        opcionId,
        votadoEn: admin.firestore.FieldValue.serverTimestamp()
      });
      transaction.update(encuestaRef, {
        conteosVotos: {
          ...conteosVotos,
          [opcionId]: (Number(conteosVotos[opcionId]) || 0) + 1
        },
        totalVotos: (Number(encuesta.totalVotos) || 0) + 1,
        actualizadaEn: admin.firestore.FieldValue.serverTimestamp()
      });
    });
    return { success: true };
  }

  if (accion === "cerrar") {
    if (!esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "Solo administración puede cerrar encuestas.");
    }
    const encuestaId = (request.data?.encuestaId || "").toString();
    if (!encuestaId || encuestaId.includes("/")) {
      throw new functions.https.HttpsError("invalid-argument", "Selecciona una encuesta válida.");
    }
    const encuestaRef = encuestaClubRef(encuestaId);
    await db.runTransaction(async (transaction) => {
      const encuestaSnap = await transaction.get(encuestaRef);
      if (!encuestaSnap.exists) {
        throw new functions.https.HttpsError("not-found", "La encuesta ya no existe.");
      }
      if (encuestaSnap.data()?.estado === "cerrada") return;
      transaction.update(encuestaRef, {
        estado: "cerrada",
        cerradaEn: admin.firestore.FieldValue.serverTimestamp(),
        cerradaPor: uid,
        actualizadaEn: admin.firestore.FieldValue.serverTimestamp()
      });
    });
    return { success: true };
  }

  if (accion === "eliminar") {
    if (!esAdmin) {
      throw new functions.https.HttpsError("permission-denied", "Solo administración puede eliminar encuestas.");
    }
    const encuestaId = (request.data?.encuestaId || "").toString();
    if (!encuestaId || encuestaId.includes("/")) {
      throw new functions.https.HttpsError("invalid-argument", "Selecciona una encuesta válida.");
    }
    const encuestaRef = encuestaClubRef(encuestaId);
    const encuestaSnap = await encuestaRef.get();
    if (!encuestaSnap.exists) {
      throw new functions.https.HttpsError("not-found", "La encuesta ya no existe.");
    }
    if (encuestaSnap.data()?.estado !== "cerrada") {
      throw new functions.https.HttpsError(
        "failed-precondition",
        "Solo se pueden eliminar encuestas que ya estén cerradas."
      );
    }

    await db.recursiveDelete(encuestaRef);
    return { success: true };
  }

  throw new functions.https.HttpsError("invalid-argument", "Acción de encuesta no válida.");
});

/**
 * Cloud Function para SUSCRIBIR un token de dispositivo a un tema (topic).
 */
exports.subscribeToTopic = functions.https.onCall(async (data, context) => {
  // Debug: log incoming data for troubleshooting
  try {
    functions.logger.info('subscribeToTopic incoming data', data);
  } catch (e) {
    functions.logger.warn('subscribeToTopic failed to log data', e);
  }

  // Be defensive: some clients may nest payload under data
  const token = (typeof data?.token === 'string' && data.token) || (typeof data?.data?.token === 'string' && data.data.token);
  const topic = (typeof data?.topic === 'string' && data.topic) || (typeof data?.data?.topic === 'string' && data.data.topic);

  if (!token || !topic) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "La función debe ser llamada con 'token' y 'topic'."
    );
  }

  try {
    // Usa el SDK de Admin para suscribir el token al tema.
    await admin.messaging().subscribeToTopic(token, topic);
    functions.logger.info('subscribeToTopic success', { token, topic });
    return { success: true, message: `Suscrito a ${topic}` };
  } catch (error) {
    functions.logger.error('subscribeToTopic error', { topic, error });
    throw new functions.https.HttpsError(
      "internal",
      "No se pudo completar la suscripción.",
      error
    );
  }
});


/**
 * Cloud Function para ENVIAR notificaciones push a un tema (topic).
 */
exports.sendPushNotification = functions.https.onCall(async (data, context) => {
  // Log incoming data for troubleshooting
  try {
    functions.logger.info('sendPushNotification incoming data', data);
  } catch (e) {
    functions.logger.warn('sendPushNotification failed to log data', e);
  }

  // Be defensive: accept both flat and nested payloads
  const topic = (typeof data?.topic === 'string' && data.topic) || (typeof data?.data?.topic === 'string' && data.data.topic);
  const title = (typeof data?.title === 'string' && data.title) || (typeof data?.data?.title === 'string' && data.data.title);
  const body = (typeof data?.body === 'string' && data.body) || (typeof data?.data?.body === 'string' && data.data.body);

  if (!topic || !title || !body) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "La función debe ser llamada con 'topic', 'title' y 'body'."
    );
  }

  // Build FCM v1 webpush message
  const message = {
    topic,
    webpush: {
      notification: {
        title: title,
        body: body,
      },
      fcmOptions: {
        link: `https://www.clubdeportivovikingas.cl/entrenamientos`,
      },
    },
  };

  try {
    const response = await admin.messaging().send(message);
    functions.logger.info('sendPushNotification success', { topic, title, body, response });
    return { success: true, messageId: response };
  } catch (error) {
    functions.logger.error('sendPushNotification error', { topic, error });
    throw new functions.https.HttpsError(
      "unknown",
      "No se pudo enviar la notificación.",
      error
    );
  }
});

/**
 * Borra automáticamente los mensajes del muro (sugerenciasClub) con más de 7 días de antigüedad.
 */
exports.limpiarMurosMensajesClub = onSchedule(
  { schedule: "every 24 hours", timeZone: "America/Santiago" },
  async () => {
    const LIMITE_DIAS = 7;
    const cortePorFecha = admin.firestore.Timestamp.fromMillis(
      Date.now() - LIMITE_DIAS * 24 * 60 * 60 * 1000
    );

    const snapshot = await admin
      .firestore()
      .collection("sugerenciasClub")
      .where("createdAt", "<", cortePorFecha)
      .get();

    if (snapshot.empty) {
      functions.logger.info("limpiarMurosMensajesClub: no hay mensajes vencidos");
      return;
    }

    const batch = admin.firestore().batch();
    snapshot.docs.forEach((docSnap) => batch.delete(docSnap.ref));
    await batch.commit();

    functions.logger.info(`limpiarMurosMensajesClub: se borraron ${snapshot.size} mensajes vencidos`);
  }
);

const obtenerMesActualSantiago = (fecha = new Date()) => {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit"
  }).formatToParts(fecha);
  const anio = partes.find((parte) => parte.type === "year")?.value;
  const mes = partes.find((parte) => parte.type === "month")?.value;

  if (!anio || !mes) {
    throw new Error("No se pudo determinar el mes actual en Chile.");
  }

  return `${anio}-${mes}`;
};

const ESTADOS_PAGO_MENSUALIDAD = new Set(["pagado", "pendiente", "aplazado", "atrasado"]);
const obtenerEstadoPagoMensualidad = (pago = {}) => {
  const estado = (pago.estado || "").toString().trim().toLowerCase();
  if (ESTADOS_PAGO_MENSUALIDAD.has(estado)) return estado;
  return pago.pagado === true ? "pagado" : "pendiente";
};

exports.manageMonthlyPayments = onCall(async (request) => {
  const uid = await resolverUidAutenticado(request.data, { auth: request.auth });
  if (!uid) {
    throw new functions.https.HttpsError("unauthenticated", "Inicia sesión para consultar los pagos.");
  }

  const accion = (request.data?.accion || "").toString();
  if (!["listar-admin", "actualizar-admin", "actualizar-habilitacion-admin", "estado-jugadora"].includes(accion)) {
    throw new functions.https.HttpsError("invalid-argument", "La acción de pagos no es válida.");
  }

  const db = admin.firestore();
  if (accion === "estado-jugadora") {
    const [registroSnapshot, jugadoraSnapshot, loginSnapshot] = await Promise.all([
      db.collection("jugadoraRegistro").doc(uid).get(),
      db.collection("jugadoras").doc(uid).get(),
      db.collection("jugadorasLogin").doc(uid).get()
    ]);
    const estadoAcceso = (jugadoraSnapshot.data()?.estado || loginSnapshot.data()?.estado || "")
      .toString()
      .trim()
      .toLowerCase();

    if (!registroSnapshot.exists || estadoAcceso !== "aprobada") {
      return { atrasada: false };
    }

    const mesActual = obtenerMesActualSantiago();
    const [pagoSnapshot, configuracionSnapshot] = await Promise.all([
      db.collection("pagosMensualidad").doc(`${mesActual}_${uid}`).get(),
      db.collection("pagosConfiguracion").doc(uid).get()
    ]);
    const estadoPago = obtenerEstadoPagoMensualidad(pagoSnapshot.data() || {});
    return {
      atrasada: configuracionSnapshot.data()?.habilitada !== false && estadoPago === "atrasado"
    };
  }

  const rol = await obtenerRolEncuestaVK(uid);
  if (rol !== "admin") {
    throw new functions.https.HttpsError("permission-denied", "Solo administración puede gestionar los pagos.");
  }

  if (accion === "actualizar-habilitacion-admin") {
    const jugadoraId = (request.data?.jugadoraId || "").toString().trim();
    const habilitada = request.data?.habilitada;
    if (!jugadoraId || jugadoraId.includes("/") || typeof habilitada !== "boolean") {
      throw new functions.https.HttpsError("invalid-argument", "El estado de activación no es válido.");
    }

    const jugadoraRef = db.collection("jugadoraRegistro").doc(jugadoraId);
    const configuracionRef = db.collection("pagosConfiguracion").doc(jugadoraId);
    await db.runTransaction(async (transaction) => {
      const jugadoraSnapshot = await transaction.get(jugadoraRef);
      if (!jugadoraSnapshot.exists) {
        throw new functions.https.HttpsError("not-found", "No se encontró la jugadora.");
      }

      const datosJugadora = jugadoraSnapshot.data() || {};
      const equipos = obtenerEquiposJugadoraEncuesta(datosJugadora)
        .filter((equipo) => ["ascenso", "serieC", "escuela"].includes(equipo));
      if (equipos.length === 0) {
        throw new functions.https.HttpsError("failed-precondition", "La jugadora no pertenece a un equipo válido.");
      }

      transaction.set(configuracionRef, {
        jugadoraId,
        habilitada,
        actualizado: admin.firestore.FieldValue.serverTimestamp()
      });
    });

    return { success: true };
  }

  const mes = (request.data?.mes || "").toString();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) {
    throw new functions.https.HttpsError("invalid-argument", "Selecciona un mes válido.");
  }
  if (mes !== obtenerMesActualSantiago()) {
    throw new functions.https.HttpsError("failed-precondition", "Solo se puede gestionar el mes actual.");
  }

  if (accion === "listar-admin") {
    const [jugadorasSnapshot, pagosSnapshot, configuracionesSnapshot] = await Promise.all([
      db.collection("jugadoraRegistro").get(),
      db.collection("pagosMensualidad").where("mes", "==", mes).get(),
      db.collection("pagosConfiguracion").get()
    ]);

    const jugadoras = jugadorasSnapshot.docs
      .map((jugadoraSnap) => {
        const datos = jugadoraSnap.data() || {};
        const equipos = obtenerEquiposJugadoraEncuesta(datos)
          .filter((equipo) => ["ascenso", "serieC", "escuela"].includes(equipo));

        return {
          id: jugadoraSnap.id,
          nombre: (datos.nombre || "").toString().trim(),
          apellido: (datos.apellido || "").toString().trim(),
          equipos
        };
      })
      .filter((jugadora) => jugadora.equipos.length > 0)
      .sort((a, b) => {
        const apellido = a.apellido.localeCompare(b.apellido, "es");
        return apellido || a.nombre.localeCompare(b.nombre, "es");
      });

    const estadosPagoPorJugadora = Object.fromEntries(
      pagosSnapshot.docs
        .map((pagoSnap) => pagoSnap.data())
        .filter((pago) => pago.jugadoraId)
        .map((pago) => [pago.jugadoraId, obtenerEstadoPagoMensualidad(pago)])
    );
    const habilitacionesPorJugadora = Object.fromEntries(
      configuracionesSnapshot.docs.map((configuracion) => [
        configuracion.id,
        configuracion.data()?.habilitada !== false
      ])
    );

    return { jugadoras, estadosPagoPorJugadora, habilitacionesPorJugadora };
  }

  const jugadoraId = (request.data?.jugadoraId || "").toString().trim();
  const estado = (request.data?.estado || "").toString().trim().toLowerCase();
  if (!jugadoraId || jugadoraId.includes("/") || !ESTADOS_PAGO_MENSUALIDAD.has(estado)) {
    throw new functions.https.HttpsError("invalid-argument", "El estado de pago no es válido.");
  }

  const jugadoraRef = db.collection("jugadoraRegistro").doc(jugadoraId);
  const configuracionRef = db.collection("pagosConfiguracion").doc(jugadoraId);
  const pagoRef = db.collection("pagosMensualidad").doc(`${mes}_${jugadoraId}`);
  await db.runTransaction(async (transaction) => {
    const [jugadoraSnapshot, configuracionSnapshot] = await Promise.all([
      transaction.get(jugadoraRef),
      transaction.get(configuracionRef)
    ]);
    if (!jugadoraSnapshot.exists) {
      throw new functions.https.HttpsError("not-found", "No se encontró la jugadora.");
    }

    const datosJugadora = jugadoraSnapshot.data() || {};
    if (configuracionSnapshot.data()?.habilitada === false) {
      throw new functions.https.HttpsError(
        "failed-precondition",
        "Los pagos de esta jugadora están desactivados."
      );
    }

    const equipos = obtenerEquiposJugadoraEncuesta(datosJugadora)
      .filter((equipo) => ["ascenso", "serieC", "escuela"].includes(equipo));
    if (equipos.length === 0) {
      throw new functions.https.HttpsError("failed-precondition", "La jugadora no pertenece a un equipo válido.");
    }

    transaction.set(pagoRef, {
      mes,
      jugadoraId,
      nombre: (datosJugadora.nombre || "").toString().trim(),
      apellido: (datosJugadora.apellido || "").toString().trim(),
      equipos,
      estado,
      actualizado: admin.firestore.FieldValue.serverTimestamp()
    });
  });

  return { success: true };
});

exports.limpiarPagosMensualidad = onSchedule(
  { schedule: "5 0 1 * *", timeZone: "America/Santiago" },
  async () => {
    const mesActual = obtenerMesActualSantiago();
    const pagosRef = admin.firestore().collection("pagosMensualidad");
    let totalEliminados = 0;

    while (true) {
      const vencidos = await pagosRef
        .where("mes", "<", mesActual)
        .orderBy("mes")
        .limit(400)
        .get();

      if (vencidos.empty) break;

      const batch = admin.firestore().batch();
      vencidos.docs.forEach((pago) => batch.delete(pago.ref));
      await batch.commit();
      totalEliminados += vencidos.size;

      if (vencidos.size < 400) break;
    }

    functions.logger.info("limpiarPagosMensualidad completado", {
      mesActual,
      totalEliminados
    });
  }
);