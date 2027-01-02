import type { agentsText } from "../../en/app/agents";
import type { TranslationOf } from "../../messages";

const agents: TranslationOf<typeof agentsText> = {
  title: "Agentes",
  intro:
    "Mirli está hecho para que lo manejen agentes de IA a través de MCP, no solo esta app. Esta página es el centro de control: quién se ha conectado, qué ha llamado y cómo fue.",

  stats: {
    calls: "Llamadas (24 h)",
    callsHint: "{count} en total",
    sounds: "Sonidos por MCP",
    soundsHint: "en la biblioteca",
    active: "Agentes activos",
    activeHint: "{count} conectados alguna vez",
    errors: "Errores",
    errorsHint: "última llamada {when}",
  },

  tabs: {
    overview: "Resumen",
    skills: "Skills",
  },

  connect: {
    title: "Conectar un agente",
    http: "Streamable HTTP (preferido)",
    copyEndpoint: "Copiar el endpoint de MCP",
    copyClaude: "Copiar el comando claude mcp add",
    stdio: "Puente stdio (clientes sin transporte HTTP)",
    copyStdio: "Copiar el comando stdio",
    stdioAbout:
      "Reenvía las peticiones a este servidor por HTTP en lugar de cargar modelos por su cuenta, así que las llamadas hechas con él también aparecen abajo, con la etiqueta <code>stdio</code>.",
    unavailable:
      "Este servidor no admite conexiones de agentes. Para manejar Mirli desde Claude Code u otro cliente MCP, ejecútalo en tu propio equipo.",
  },
  copied: "Copiado",

  skills: {
    title: "Skills",
    about:
      "Mirli incluye skills de agente que enseñan a un agente conectado a usarlo bien: escribir prompts para modelos de texto a audio, comprobar licencias o sonorizar un proyecto entero. Instálalos una vez y cualquier agente que lea skills de este equipo los encontrará.",
    installed: "Instalado",
    none: "No se encontraron skills incluidos.",
    target: "Destino de la instalación",
    chooseTarget: "Elige un destino",
    targetNotFound: "{name} (no encontrado)",
    installAll: "Instalar todos los skills",
    terminal: "O desde la terminal: <code>soundbox skills install</code>",
  },

  clients: {
    title: "Agentes conectados",
    empty:
      "Aún no se ha conectado ningún agente. Añade el endpoint de arriba a tu cliente y llama a <code>mirli.list_models</code> para comprobarlo.",
    active: "activo",
    seen: "visto {when}",
    calls: { one: "<n>{count}</n> llamada", many: "<n>{count}</n> de llamadas", other: "<n>{count}</n> llamadas" },
    sounds: { one: "<n>{count}</n> sonido", many: "<n>{count}</n> de sonidos", other: "<n>{count}</n> sonidos" },
    sessions: { one: "<n>{count}</n> sesión", many: "<n>{count}</n> de sesiones", other: "<n>{count}</n> sesiones" },
    errors: { one: "{count} error ({rate}%)", many: "{count} de errores ({rate}%)", other: "{count} errores ({rate}%)" },
  },

  telemetry: {
    offer:
      "¿Quieres las llamadas MCP en Jaeger, Honeycomb u otro backend OTLP? Define un endpoint de colector en <link>Ajustes</link>, sin instalar nada más.",
    exporting: "Exportando trazas y métricas a <code>{endpoint}</code>",
  },

  calls: {
    title: "Llamadas recientes",
    live: "En vivo",
    search: "Buscar llamadas…",
    noMatches: "Ninguna llamada coincide con “{query}”.",
    empty: "Aún no hay nada: las llamadas hechas al endpoint de MCP de arriba aparecen aquí en tiempo real.",
    unknownClient: "desconocido",
    transport: "<name>transporte:</name> {value}",
    session: "<name>sesión:</name> <code>{value}</code>",
    job: "<name>trabajo:</name> <code>{value}</code>",
  },
};

export default agents;
