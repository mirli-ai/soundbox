import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "Kostenloser KI-Musikgenerator: Songs und Instrumentals | Mirli",
    description:
      "Erstelle Instrumentals und Songs mit Songtext aus einem Text-Prompt. Mirli ist ein kostenloser Open-Source-KI-Musikgenerator. Hör dir {count} Tracks in voller Länge an, von Country und Reggaeton bis K-Pop und Drift Phonk, jeweils mit dem genauen Prompt dahinter.",
    breadcrumb: "Musik",
  },
  rail: {
    music: "Musik",
    genres: "Genres",
    links: {
      overview: "Übersicht",
      library: "Bibliothek",
      craft: "Richtig prompten",
    },
    cta: {
      title: "Mach deinen eigenen",
      body: "Jeden Prompt hier darfst du kopieren, bearbeiten und neu rendern.",
      action: "Generator öffnen",
    },
  },
  player: {
    play: "{title} abspielen",
    pause: "{title} pausieren",
    copyCurrent: "Prompt dieses Tracks kopieren",
  },
  hero: {
    eyebrow: "Kostenlos · Open Source · Läuft auf deinem Rechner",
    title: "Kostenloser KI-Musikgenerator",
    lede:
      "Beschreib einen Track und du bekommst ein Instrumental oder einen ganzen Song, der deinen Songtext singt. Zu jedem Beispiel gibt es den Prompt, aus dem es entstanden ist.",
    generate: "Eigenen Track generieren",
    browse: "Bibliothek durchstöbern",
  },
  listen: {
    title: "Reinhören",
    all: { one: "{count} Track", other: "Alle {count} Tracks" },
    madeWith: "Erstellt mit {models}.",
  },
  genres: {
    title: "Nach Genre stöbern",
  },
  how: {
    title: "So funktioniert's",
    more: "Richtig prompten",
    steps: {
      describe: {
        label: "Beschreiben",
        body: "Genre, Instrumente, Tempo und Stimmung, in einfachen Worten.",
      },
      lyrics: {
        label: "Songtext hinzufügen",
        body: "Optional. Markier Strophe und Refrain, und das Modell singt sie.",
      },
      render: {
        label: "Rendern",
        body: "Auf deinem eigenen Rechner, kostenlos, ohne Konto und ohne Abrechnung pro Track.",
      },
    },
  },
  faq: {
    title: "Fragen",
    items: {
      free: {
        question: "Ist das wirklich kostenlos?",
        answer:
          "Ja. Mirli steht unter der MIT-Lizenz und die Musikmodelle laufen auf deinem eigenen Rechner, also gibt es kein Konto, kein Abo und kein Credit-System.",
      },
      commercial: {
        question: "Darf ich die Musik kommerziell nutzen?",
        answer:
          "Das hängt vom Modell ab, das sie gerendert hat, und jeder Track nennt sein Modell. ACE-Step 1.5 steht unter MIT, ohne Umsatzgrenze. Stable Audio 3.0 Small Music ist für kommerzielle Nutzung kostenlos, solange dein Jahresumsatz unter 1 Mio. $ liegt.",
      },
      vocals: {
        question: "Kann es meinen Songtext singen?",
        answer:
          "Ja. ACE-Step 1.5 und MiniMax-Music3 nehmen einen Songtext entgegen und singen ihn. Die Songs hier sind auf Englisch, Spanisch, Portugiesisch und Koreanisch gesungen.",
      },
      hardware: {
        question: "Welche Hardware brauche ich?",
        answer:
          "Stable Audio 3.0 Small Music braucht etwa 2,4 GB Grafikspeicher und ACE-Step 1.5 Turbo etwa 7,1 GB. Die XL-Modelle brauchen etwa 14 GB. Jedes Modell läuft auch auf dem Prozessor, nur langsamer.",
      },
    },
  },
  closing: {
    body: "Mach den nächsten selbst.",
    download: "Mirli herunterladen",
  },
};

export default music;
