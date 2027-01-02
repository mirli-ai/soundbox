import type { consoleText } from "../../en/app/console";
import type { TranslationOf } from "../../messages";

const consoleDesk: TranslationOf<typeof consoleText> = {
  title: "Consola",
  meter: "Progreso: {percent}%",
  tagline: "Consola · Mk I · rack de texto a sfx",

  lamps: {
    power: "Enc.",
    ready: "Listo",
    busy: "Ocupado",
    error: "Err",
  },

  phases: {
    queued: "EN COLA",
    installing: "INSTALA",
    loading: "CARGA",
    downloading: "BAJANDO",
    generating: "GENERA",
    encoding: "CODIF.",
    done: "HECHO",
    busy: "OCUPADO",
    error: "ERROR",
    ready: "LISTO",
    starting: "INICIO",
  },

  session: "sesión {id}",
  newSession: "nueva sesión",
  switchToChat: "Cambiar a la vista de conversación",
  chatHint: "Vista de conversación (misma sesión)",

  model: {
    title: "Modelo",
    mono: "mono",
    stereo: "estéreo",
    scanning: "Buscando…",
    none: "No hay modelos",
    tooltip: "{name} · {status} · máx. {seconds} s · {licence}",
    statuses: {
      not_installed: "sin instalar",
      needs_runtime: "falta el runtime",
      installed: "instalado",
      downloading: "descargando",
      loaded: "cargado",
      incomplete: "incompleto",
      error: "error",
    },
    install: "instalar en Modelos →",
  },

  program: {
    title: "Programa",
    hint: "material · acción · espacio",
    enhance: "mejorar",
    enhancing: "mejorando…",
    undo: "deshacer",
    placeholder:
      "caja pesada de madera que cae sobre un suelo de cemento, micrófono cercano, sala seca",
    prompt: "Prompt",
    reject: "Evitar",
    rejectHint: "Prompt negativo: lo que hay que evitar",
    rejectUnsupported: "Este modelo no admite prompt negativo",
    negativePlaceholder: "reverb, música, voces",
    notWired: "(no conectado en este modelo)",
    negativePrompt: "Prompt negativo",
  },

  transport: {
    title: "Transporte",
    gen: "Gen",
    generate: "Generar",
    queueAnother: "Poner otra generación en cola",
    stop: "Detener",
    stopLabel: "Detener el trabajo en curso",
    estimate: "Est.",
    takes: "Variaciones",
    out: "Sal.",
    queuePosition: "n.º {position} en cola",
  },

  parameters: {
    title: "Parámetros",
    hint: "{model} · doble clic en un control para restablecerlo",
    length: "Duración",
    takes: "Variaciones",
    steps: "Pasos",
    guidance: "Guía",
    seed: "Semilla",
    random: "AZAR",
    roll: "Sacar una semilla nueva",
    rollHint: "Saca una semilla nueva y la fija",
    lock: "Fijar",
    lockHint: "Fijada: siempre la misma semilla. Sin fijar: una semilla nueva por generación.",
  },

  controls: {
    drag: "Arrastra",
    dragReset: "Arrastra · doble clic para restablecer",
    turn: "Arrastra arriba/abajo · Shift para ajuste fino",
    turnReset: "Arrastra arriba/abajo · Shift para ajuste fino · doble clic para restablecer",
  },

  patches: {
    title: "Memoria de patches",
    store: "Guardar",
    storeHint: "Actívalo y pulsa una ranura para sobrescribirla con el panel actual",
    clear: "Borr.",
    clearHint: "Actívalo y pulsa una ranura para vaciarla",
    pressToOverwrite: "Pulsa para sobrescribir",
    pressToClear: "Pulsa para vaciar",
    pressToRecall: "Pulsa para recuperar",
    emptyHint: "Vacía: pulsa para guardar el panel actual",
    empty: "(vacía)",
    unnamed: "vacía",
    about:
      "Una ranura guarda todos los controles, incluido el prompt. Ranura vacía: pulsa para guardar. Ranura ocupada: pulsa para recuperar; activa antes Guardar o Borr. para sobrescribirla o vaciarla. Se guarda solo en este navegador.",
  },

  monitor: {
    title: "Monitor",
    sounds: { one: "{count} sonido", many: "{count} de sonidos", other: "{count} sonidos" },
    none: "vacío",
    empty: "El resultado aparece aquí. Todo lo que generas está también en la Biblioteca.",
    lostContact: "Se perdió la conexión con el trabajo: {error}",
    recall: "Llevar al panel",
    recallLabel: "Recuperar estos ajustes en el panel",
    failed: "El trabajo falló.",
    cancelled: "Cancelado",
  },

  summary: {
    seed: "semilla {seed}",
    steps: "{steps} pasos",
    without: "sin “{prompt}”",
  },

  instruments: {
    drums: "Batería",
    vocals: "Voz",
    bass: "Bajo",
    guitar: "Guitarra",
    keys: "Teclados",
    other: "Otros",
  },
};

export default consoleDesk;
