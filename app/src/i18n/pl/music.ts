import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "Darmowy generator muzyki AI: piosenki i utwory instrumentalne | Mirli",
    description:
      "Twórz utwory instrumentalne i piosenki z tekstem na podstawie opisu tekstowego. Mirli to darmowy generator muzyki AI open source. Posłuchaj całych utworów ({count}), od country i reggaetonu po K-pop i drift phonk, a przy każdym zobacz dokładny prompt, z którego powstał.",
    breadcrumb: "Muzyka",
  },
  rail: {
    music: "Muzyka",
    genres: "Gatunki",
    links: {
      overview: "Przegląd",
      library: "Biblioteka",
      craft: "Jak pisać prompty",
    },
    cta: {
      title: "Zrób własny",
      body: "Każdy prompt stąd możesz skopiować, zmienić i wygenerować od nowa.",
      action: "Otwórz generator",
    },
  },
  player: {
    play: "Odtwórz {title}",
    pause: "Wstrzymaj {title}",
    copyCurrent: "Kopiuj prompt tego utworu",
  },
  hero: {
    eyebrow: "Za darmo · Open source · Działa na twoim komputerze",
    title: "Darmowy generator muzyki AI",
    lede:
      "Opisz utwór, a dostaniesz wersję instrumentalną albo całą piosenkę, w której model śpiewa twój tekst. Przy każdym przykładzie jest prompt, z którego powstał.",
    generate: "Wygeneruj własny",
    browse: "Przeglądaj bibliotekę",
  },
  listen: {
    title: "Posłuchaj",
    all: { one: "{count} utwór", few: "Wszystkie {count} utwory", many: "Wszystkie {count} utworów", other: "Wszystkie {count} utworu" },
    madeWith: "Zrobione przy użyciu {models}.",
  },
  genres: {
    title: "Przeglądaj według gatunku",
  },
  how: {
    title: "Jak to działa",
    more: "Jak pisać prompty",
    steps: {
      describe: {
        label: "Opisz",
        body: "Gatunek, instrumenty, tempo i nastrój, zwykłymi słowami.",
      },
      lyrics: {
        label: "Dodaj tekst",
        body: "Opcjonalnie. Oznacz zwrotkę i refren, a model je zaśpiewa.",
      },
      render: {
        label: "Wygeneruj",
        body: "Na twoim własnym komputerze, za darmo, bez konta i bez rachunku za każdy utwór.",
      },
    },
  },
  faq: {
    title: "Pytania",
    items: {
      free: {
        question: "Czy to naprawdę za darmo?",
        answer:
          "Tak. Mirli ma licencję MIT, a modele muzyczne działają na twoim własnym komputerze, więc nie ma konta, subskrypcji ani systemu kredytów.",
      },
      commercial: {
        question: "Czy mogę używać tej muzyki komercyjnie?",
        answer:
          "To zależy od modelu, który ją wygenerował, a każdy utwór podaje swój model. ACE-Step 1.5 ma licencję MIT, bez limitu przychodów. Stable Audio 3.0 Small Music możesz za darmo używać komercyjnie, jeśli twoje roczne przychody nie przekraczają 1 mln USD.",
      },
      vocals: {
        question: "Czy może zaśpiewać mój tekst?",
        answer:
          "Tak. ACE-Step 1.5 i MiniMax-Music3 przyjmują tekst piosenki i go śpiewają. Piosenki na tej stronie są śpiewane po angielsku, hiszpańsku, portugalsku i koreańsku.",
      },
      hardware: {
        question: "Jakiego sprzętu potrzebuję?",
        answer:
          "Stable Audio 3.0 Small Music potrzebuje około 2,4 GB pamięci wideo, a ACE-Step 1.5 Turbo około 7,1 GB. Modele XL potrzebują około 14 GB. Każdy model działa też na procesorze, tylko wolniej.",
      },
    },
  },
  closing: {
    body: "Następny zrób sam.",
    download: "Pobierz Mirli",
  },
};

export default music;
