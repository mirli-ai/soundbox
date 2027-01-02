import type { cloudSignupText } from "../../en/app/cloud-signup";
import type { TranslationOf } from "../../messages";

const cloudSignup: TranslationOf<typeof cloudSignupText> = {
  title: "Mirli Cloud",
  description:
    "Todo Mirli, sin tarjeta gráfica. Crea efectos de sonido, música y voces en nuestras GPU y paga solo por lo que generes. Aún no está abierto.",
  email: "Correo electrónico",
  emailPlaceholder: "tu@ejemplo.com",
  join: "Unirme a la lista de espera",
  note: "Un solo correo cuando abra, nada más. El enlace que incluye te quita de la lista.",
  joined: "<b>Ya estás en la lista.</b> Escribiremos a {email} una sola vez, cuando abra Mirli Cloud.",
  anotherAddress: "Usar otra dirección",
  surveyIntro: "<b>Ya estás en la lista.</b> Cuatro preguntas rápidas, todas opcionales.",
  skip: "Omitir",
  send: "Enviar",
  survey: {
    use: {
      label: "¿Qué crearías?",
      options: { music: "Música", voice: "Voces", sfx: "Efectos de sonido", mix: "Un poco de todo" },
    },
    made_for: {
      label: "¿Para qué es?",
      options: {
        videos: "Videos",
        games: "Videojuegos",
        podcasts: "Podcasts",
        music: "Música",
        other: "Otra cosa",
      },
    },
    gpu: {
      label: "¿Tienes una tarjeta gráfica que ejecute IA?",
      options: { yes: "Sí", no: "No", unsure: "No lo sé" },
    },
    heard: {
      label: "¿Cómo conociste Mirli?",
      options: {
        search: "Buscador",
        social: "YouTube o redes sociales",
        github: "GitHub",
        friend: "Por un amigo",
        other: "En otro sitio",
      },
    },
  },
};

export default cloudSignup;
