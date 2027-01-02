/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Disponible en la próxima versión",
    notYet: "La descarga actual todavía no lo incluye.",
    guide: "Leer la guía",
    questions: "Preguntas",
    more: "Más",
    loading: "Cargando",
    failed: "No se pudo cargar el sonido. Inténtalo de nuevo.",
  },
  voiceDesign: {
    link: "Describe una voz",
    seo: {
      title: "Diseño de voz con IA: descríbela y escúchala | Mirli",
      description:
        "Escribe cómo debería sonar alguien y escucha tres voces que encajan. Quédate con la que te guste y úsala en todo Mirli. Gratis, de código abierto y en tu ordenador.",
    },
    title: "Describe una voz",
    lede: "Escribe cómo debería sonar alguien. Mirli lee una frase con tres voces distintas y tú te quedas con la que te guste.",
    demo: "Cinco voces que pedimos",
    takes: "Una descripción, tres tomas",
    take: "Toma {n}",
    note: "Son tomas reales de VoxCPM2. Elegimos una de tres para cada descripción e igualamos el volumen.",
    steps: {
      title: "Cómo crear una",
      items: [
        "En Voice Lab, abre Describe y escribe la edad, el tono, el ritmo y el ánimo que buscas.",
        "Escucha las tres tomas. Si ninguna encaja, cambia una palabra y prueba otra vez.",
        "Ponle nombre a la que te guste y guárdala. Podrás elegirla siempre que Mirli pida una voz.",
      ],
    },
    questions: [
      {
        question: "¿Qué modelos pueden hacerlo?",
        answer:
          "VoxCPM2 es el que hemos probado. Habla 30 idiomas y sigue leyendo con la voz que creó. Qwen3 TTS VoiceDesign cubre 10 idiomas, y los modelos Irodori VoiceDesign son para japonés.",
      },
      {
        question: "¿Puedo usar la voz en algo que venda?",
        answer: "Con VoxCPM2, sí. Tiene licencia Apache 2.0, que permite el uso comercial. Otros modelos tienen sus propias condiciones, y la página de cada uno las indica.",
      },
      {
        question: "¿Puede hacerlo mi agente de programación?",
        answer: "Sí. Es la herramienta mirli.design_voice por MCP, o POST /api/voices/design si escribes tu propio código.",
      },
    ],
    links: { voices: "Escucha las voces incluidas" },
  },
  loops: {
    link: "Bucles sin cortes",
    seo: {
      title: "Crea bucles perfectos de efectos y ambientes | Mirli",
      description:
        "Crea sonidos de lluvia, motores y salas que se repiten sin cortes. Compara un bucle con una toma normal y haz los tuyos gratis en tu ordenador.",
    },
    title: "Bucles sin cortes",
    lede: "Lluvia, motores, un fuego en la habitación de al lado. Activa Loop y el final del sonido enlaza con el principio, así que puede sonar todo el tiempo que necesites.",
    demo: {
      sound: "Sonido",
      setting: "Ajuste de bucle",
      on: "Loop activado",
      off: "Loop desactivado",
    },
    sounds: {
      campfire: "Hoguera",
      engine: "Sala de máquinas",
      rain: "Lluvia",
      cave: "Cueva",
    },
    note: "El mismo texto en los dos casos, y los dos en repetición. Con Loop desactivado se oye cómo el sonido se apaga y vuelve a empezar.",
    steps: {
      title: "Cómo crear uno",
      items: [
        "Abre la pestaña SFX y describe un sonido continuo, como el viento o una máquina.",
        "Pon una duración de 2 segundos o más y haz clic en Loop.",
        "Genéralo y haz clic en Repeat this sound en el reproductor para oírlo dar vueltas.",
      ],
    },
    questions: [
      {
        question: "¿Funcionará el bucle en mi motor de juego?",
        answer:
          "El archivo WAV lleva sus puntos de bucle, y los motores que los leen lo repiten al importarlo. En Godot 4, deja Loop Mode en Detect From WAV al importar.",
      },
      {
        question: "¿Por qué mi bucle no dura lo que pedí?",
        answer: "Mirli busca el punto donde el final encaja mejor con el principio, así que puede quedar un poco más corto o más largo. Aquí pedimos 8 segundos de lluvia y salieron 7.",
      },
      {
        question: "¿Puedo hacer un bucle con un sonido que ya tengo?",
        answer: "Sí. Arrastra sobre la forma de onda y haz clic en Set loop para marcar la parte que se repite. Eso solo la marca. No suaviza la unión.",
      },
    ],
    links: { sfx: "Explora efectos de sonido", library: "Biblioteca de sonidos gratis" },
  },
};
