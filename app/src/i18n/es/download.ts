import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Descarga Mirli para Windows, macOS y Linux | Mirli",
    description:
      "Descarga la app de escritorio Mirli para Windows 10/11, macOS o Linux. Gratis, de código abierto y sin cuenta. Los modelos se descargan desde la propia app.",
  },
  hero: {
    latest: "Última versión",
    free: "Gratis y de código abierto",
    headline: ["Una alternativa gratuita y de código abierto", "a ElevenLabs y Suno"],
    lede: "Efectos de sonido, música y voces.",
    downloadMirli: "Descargar Mirli",
    oneInstaller: "Un instalador, todo incluido",
    everyPlatform: "todas las plataformas",
    cloud: "¿sin GPU? Mirli Cloud",
  },
  star: "Dale una estrella en GitHub",
  installers: {
    label: "Instalación",
    title: "Elige tu plataforma",
    body: "Un instalador con todo incluido. Los modelos se descargan desde la app la primera vez que los usas. Mirli antes se llamaba Soundbox.",
    yours: "El tuyo",
    latestRelease: "Última versión",
    windows:
      "Es posible que Windows muestre un aviso porque el instalador aún no está firmado. Elige <b>Más información</b> y luego <b>Ejecutar de todas formas</b>.",
    mac:
      "Abre el .dmg y arrastra la app a <b>Aplicaciones</b>. Está firmada y certificada por Apple.",
    linux:
      "¿Usas Linux? La <latest>última versión</latest> incluye un AppImage y un .deb. Las versiones anteriores están en la <releases>página de versiones</releases>.",
  },
  cloud: {
    soon: "Próximamente",
    title: "¿No tienes tarjeta gráfica?",
    body: "Mirli Cloud ejecuta los modelos por ti, desde el navegador o la app, y solo pagas por lo que generas. Únete a la lista de espera y te escribiremos una sola vez, cuando abra.",
    cta: "Unirme a la lista de espera",
  },
  proof: {
    label: "Qué incluye",
    title: "Mira cómo funciona",
    body: "Un vistazo de treinta segundos a la app, con cifras de GitHub en directo.",
    video:
      "Mirli en treinta segundos: escribe un prompt, escucha efectos de sonido, música y voces, cambia de modelo",
    stars: "Estrellas en GitHub",
    downloads: "Descargas totales del instalador",
    latestDownloads: "{count} de {version}",
    forks: "Forks",
    inside: {
      app: "<title>La app de escritorio</title> <rest>y su servidor local. Nada sale de tu equipo.</rest>",
      engine: "<title>audio.cpp</title> <rest>el motor nativo. Sin Python que instalar.</rest>",
      mcp: "<title>Un servidor MCP</title> <rest>para que Claude Code y Cursor también puedan crear sonido.</rest>",
    },
  },
  outro: {
    title: "Hecho en abierto.",
    body: "Lee el código, abre una incidencia, envía un pull request. Una estrella ayuda a que la próxima persona lo encuentre.",
    issues: "Incidencias",
  },
  timeline: {
    label:
      "Una línea de tiempo del estudio de Mirli: cuatro pistas de efectos de sonido generados (una base de ambiente, pasos, impactos de puerta y de vidrio, y dos risers diseñados) colocadas en el tiempo mientras el cursor de reproducción avanza sobre ellas.",
    window: "Studio: todos los sonidos que generas, organizados",
  },
  siteVideo: {
    fallback: "Descargar el video",
  },
};

export default download;
