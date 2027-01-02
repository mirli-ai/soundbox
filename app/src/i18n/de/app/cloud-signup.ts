import type { cloudSignupText } from "../../en/app/cloud-signup";
import type { TranslationOf } from "../../messages";

const cloudSignup: TranslationOf<typeof cloudSignupText> = {
  title: "Mirli Cloud",
  description:
    "Das ganze Mirli, ohne eigene Grafikkarte. Mach Soundeffekte, Musik und Stimmen auf unseren GPUs und zahl nur für das, was du erstellst. Es ist noch nicht verfügbar.",
  email: "E-Mail",
  emailPlaceholder: "du@example.com",
  join: "Auf die Warteliste",
  note: "Eine E-Mail zum Start, sonst nichts. Über den Link darin kannst du dich von der Liste streichen.",
  joined: "<b>Du stehst auf der Liste.</b> Wir schreiben einmal an {email}, wenn Mirli Cloud startet.",
  anotherAddress: "Andere Adresse verwenden",
  surveyIntro: "<b>Du stehst auf der Liste.</b> Vier kurze Fragen, alle freiwillig.",
  skip: "Überspringen",
  send: "Senden",
  survey: {
    use: {
      label: "Was würdest du machen?",
      options: { music: "Musik", voice: "Stimmen", sfx: "Soundeffekte", mix: "Eine Mischung" },
    },
    made_for: {
      label: "Wofür ist es?",
      options: {
        videos: "Videos",
        games: "Games",
        podcasts: "Podcasts",
        music: "Musik",
        other: "Etwas anderes",
      },
    },
    gpu: {
      label: "Hast du eine Grafikkarte, auf der KI läuft?",
      options: { yes: "Ja", no: "Nein", unsure: "Nicht sicher" },
    },
    heard: {
      label: "Wie hast du von Mirli erfahren?",
      options: {
        search: "Suche",
        social: "YouTube oder Social Media",
        github: "GitHub",
        friend: "Freunde",
        other: "Woanders",
      },
    },
  },
};

export default cloudSignup;
