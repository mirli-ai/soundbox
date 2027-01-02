import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title:
      "Mirli: alternativa local y gratuita a ElevenLabs y Suno para efectos de sonido, música y voces con IA",
    description:
      "Alternativa gratuita y de código abierto a ElevenLabs y Suno que funciona en tu propia GPU: efectos de sonido con IA, música con letra, texto a voz y clonación de voz. Sin cuenta, sin créditos, funciona sin conexión y con un servidor MCP para Claude Code y Cursor.",
  },
  hero: {
    title: "Crea música, efectos de sonido y voces con IA",
    lede: "Usa modelos abiertos en tu navegador. Sin cuenta ni créditos.",
    tryWeb: "Probar en el navegador",
    desktop: "Descargar Mirli",
    stars: { one: "{count} estrella en GitHub", other: "{count} estrellas en GitHub" },
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "Efectos de sonido, música y voces con IA",
    line: "Efectos de sonido, música y voces con IA, hechos en tu propio ordenador.",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "Efectos de sonido",
      music: "Música",
      voices: "Voces",
      audiobooks: "Audiolibros",
      gpu: "Funciona con tu GPU",
      offline: "Funciona sin conexión",
      openSource: "Código abierto",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "Organízalo todo en una línea de tiempo",
    body: "Coloca efectos de sonido, música y diálogos en una línea de tiempo multipista, añade efectos y mézclalo todo en un solo archivo.",
    cta: "Ver el estudio",
  },
  agents: {
    eyebrow: "Para agentes",
    title: "Deja que tu agente de programación haga los sonidos",
    body: "Mirli ejecuta un servidor MCP, así que Claude Code, Cursor o cualquier cliente MCP puede generar audio y guardar los archivos directamente en tu proyecto. Abre la app y ejecuta:",
    connect: "Conectar un agente",
    reference: "Referencia de la API y MCP",
    skills: "O encárgale el trabajo entero. Mirli incluye tres skills de agente para Claude Code, así que con una frase como «añade sonido a mi juego» obtienes la lista de sonidos que necesita, cada uno generado y conectado. Tú revisas lo que hizo. <watch>Mira a Claude Code hacerlo en un juego de Godot</watch>.",
  },
  compare: {
    eyebrow: "Comparativa",
    title: "Mirli o un servicio en la nube",
    body: "Los modelos abiertos cambian consistencia por propiedad.",
    hosted: "En la nube (ElevenLabs, Suno y similares)",
    rows: {
      runsOn: ["Funciona en", "Sus GPU", "Tu equipo"],
      cost: ["Precio", "Suscripción o créditos", "Tu electricidad"],
      models: ["Modelos", "Cerrados, ajustados, consistentes", "Pesos abiertos; la calidad varía según el modelo"],
      rights: [
        "Derechos sobre el resultado",
        "Sus condiciones de servicio",
        "La licencia del modelo que lo creó, visible desde el principio",
      ],
      offline: ["Sin conexión", "No", "Sí, una vez descargados los pesos"],
      source: ["Código", "Cerrado", "MIT"],
    },
    note: "Los servicios en la nube son distintos entre sí y cambian sus condiciones, así que esta comparativa es general. Si quieres una sola voz bien ajustada sin configurar nada, un servicio en la nube te encaja mejor.",
  },
  faq: {
    eyebrow: "Preguntas frecuentes",
    title: "Preguntas",
    more: "Más información en la <docs>documentación</docs> y en la <models>página de modelos</models>.",
    items: {
      free: {
        question: "¿De verdad es gratis?",
        answer:
          "La app tiene licencia MIT. No hay cuenta ni contador de créditos. Los pesos de los modelos son aparte: cada uno tiene su propia licencia, varias prohíben el uso comercial y la licencia se muestra antes de descargar cada modelo.",
      },
      gpu: {
        question: "¿Necesito una GPU?",
        answer:
          "Con unos pocos GB de VRAM bastan los modelos verificados, y MiniMax Music 3 pide unos 10 GB. Sin GPU dedicada sigue funcionando, aunque despacio: un clip que tarda segundos en una GPU tarda minutos en la CPU.",
      },
      offline: {
        question: "¿Funciona sin conexión?",
        answer:
          "Sí, una vez descargados los pesos. La generación se hace en tu equipo y no se sube nada. La única petición que hace por su cuenta es una comprobación diaria de nuevas versiones, que envía la versión y la plataforma y nada más. Puedes desactivarla en Settings.",
      },
      commercial: {
        question: "¿Puedo usar lo que genera en un proyecto comercial?",
        answer:
          "Eso lo decide la licencia del modelo que creó el sonido, no la app. La página de modelos muestra cada licencia antes de descargar, y cualquier modelo cuya licencia no se haya podido confirmar se trata como no comercial. Esto no es asesoramiento legal: lee la licencia antes de publicar.",
      },
      mac: {
        question: "¿Funciona en Mac?",
        answer:
          "Hay instaladores para Mac con Apple silicon e Intel, y para Windows 10 y 11. También hay instaladores para Linux, como AppImage o .deb.",
      },
      models: {
        question: "¿Qué modelos ejecuta?",
        answer:
          "Cuatro están verificados de principio a fin y activados por defecto: Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo y MiniMax Music 3. Puedes activar otros 63 desde la página de modelos, y cada uno muestra su licencia antes de descargarlo.",
      },
      renamed: {
        question: "¿Esto no se llamaba Soundbox?",
        answer:
          "Sí. Mirli es el antiguo Soundbox: la misma app con un nombre nuevo. Las instalaciones, los ajustes y las bibliotecas que ya tienes siguen igual, y el comando soundbox, las herramientas MCP soundbox.* y el repositorio de GitHub conservan el nombre antiguo por ahora.",
      },
    },
  },
  download: {
    eyebrow: "Descargar",
    title: "Descarga Mirli",
    body: "Un instalador para Windows o macOS. Los modelos se descargan dentro de la app la primera vez que eliges uno. Las versiones aún no están firmadas, así que el primer arranque te pedirá confirmación.",
    agentLabel: "O deja que tu agente lo instale",
    agentPrompt: "Instala Mirli en este equipo y comprueba que funciona, siguiendo",
    readme: "Leer el README",
    guide: "Guía de instalación",
  },
  cloud: {
    eyebrow: "Mirli Cloud · Próximamente",
    title: "¿No tienes tarjeta gráfica? Usa Mirli Cloud",
    body: "Nosotros ejecutamos los modelos por ti. Crea efectos de sonido, música y voces desde el navegador o la app de Mirli y paga solo por lo que generes. Únete a la lista de espera y te escribiremos una sola vez, cuando abra.",
    cta: "Unirme a la lista de espera",
  },
  footer: {
    licenceLead: "Mirli tiene licencia MIT. Los pesos de los modelos, no.",
    licence:
      "Cada modelo tiene su propia licencia y varias prohíben el uso comercial. Mirli descarga los pesos desde Hugging Face cuando tú se lo indicas y no los redistribuye. Lo que puedes hacer con un sonido generado depende de la licencia del modelo que lo produjo.",
    label: "Pie de página",
    elsewhere: "En otros sitios",
    waitlist: "Lista de espera de Mirli Cloud",
    models: "Modelos y licencias",
    api: "API y MCP",
    press: "Kit de prensa",
    investors: "Inversores",
    privacy: "Privacidad",
    install: "Instalación",
    guides: "Guías",
    elevenlabs: "Alternativa a ElevenLabs",
    suno: "Alternativa a Suno",
    sfx: "Generador de efectos de sonido",
    gameAudio: "Audio para videojuegos",
    games: "Audio gratis para videojuegos",
    voiceovers: "Texto a voz y clonación",
    languages: "Idiomas",
  },
};

export default home;
