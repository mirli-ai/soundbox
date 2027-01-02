import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "Pozycja",
    positionValue: "{time} z {duration}",
    play: "Odtwórz {title}",
    pause: "Wstrzymaj {title}",
    nowPlaying: "Teraz odtwarzane",
    closePlayer: "Zamknij odtwarzacz",
    previous: "Poprzedni",
    next: "Następny",
  },
  rail: {
    label: "Na tej stronie",
  },
  shelf: {
    back: "Przewiń wstecz",
    forward: "Przewiń dalej",
    backNamed: "Przewiń wstecz: {title}",
    forwardNamed: "Przewiń dalej: {title}",
  },
  voices: {
    search: "Szukaj głosów",
    filters: "Filtry",
    count: "{shown} z {total} głosów",
    none: "Brak pasujących głosów",
    clear: "Wyczyść filtry",
  },
  samples: {
    placeholder: "Zastępczy",
    placeholderLog: "zastępczy",
    placeholderNote: "To nie jest wynik modelu.",
    otherModel: "Posłuchaj {title} na innym modelu",
    copyPrompt: "Kopiuj prompt",
    download: "Pobierz {title}",
    filter: "Filtruj próbki ({count})",
    filterLabel: "Filtruj próbki",
    byModel: "Według modelu",
    allModels: "Wszystkie modele",
    comparedOne:
      "Jeden prompt tutaj został wygenerowany na więcej niż jednym modelu. Przełącz pod promptem, żeby usłyszeć te same słowa na innym modelu.",
    comparedMany:
      "Prompty wygenerowane tutaj na więcej niż jednym modelu: {count}. Przełącz pod promptem, żeby usłyszeć te same słowa na innym modelu.",
    showMore: "Pokaż kolejne: {count}",
    none: "Żadna próbka w tej kolekcji do tego nie pasuje. Każdy prompt na stronie to punkt wyjścia: zmień jedno słowo i wygeneruj taki, jakiego naprawdę potrzebujesz.",
  },
};

export default tracks;
