import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title:
      "Mirli: darmowa lokalna alternatywa dla ElevenLabs i Suno do efektów dźwiękowych, muzyki i głosów AI",
    description:
      "Darmowa alternatywa open source dla ElevenLabs i Suno, działająca na twoim własnym GPU: efekty dźwiękowe AI, muzyka z tekstem, synteza mowy i klonowanie głosu. Bez konta i bez kredytów, działa offline, z serwerem MCP dla Claude Code i Cursor.",
  },
  hero: {
    title: "Twórz muzykę, efekty dźwiękowe i głosy z AI",
    lede: "Korzystaj z otwartych modeli w przeglądarce. Bez konta i kredytów.",
    tryWeb: "Wypróbuj w przeglądarce",
    desktop: "Pobierz Mirli",
    stars: { one: "{count} gwiazdka na GitHubie", few: "{count} gwiazdki na GitHubie", many: "{count} gwiazdek na GitHubie", other: "{count} gwiazdki na GitHubie" },
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "Efekty dźwiękowe, muzyka i głosy AI",
    line: "Efekty dźwiękowe, muzyka i głosy AI, tworzone na twoim własnym komputerze.",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "Efekty dźwiękowe",
      music: "Muzyka",
      voices: "Głosy",
      audiobooks: "Audiobooki",
      gpu: "Działa na twoim GPU",
      offline: "Działa offline",
      openSource: "Open source",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "Ułóż wszystko na jednej osi czasu",
    body: "Rozłóż efekty dźwiękowe, muzykę i kwestie mówione na wielościeżkowej osi czasu, dodaj efekty i zmiksuj do jednego pliku.",
    cta: "Zobacz studio",
  },
  agents: {
    eyebrow: "Dla agentów",
    title: "Niech twój agent kodujący robi dźwięki",
    body: "Mirli uruchamia serwer MCP, więc Claude Code, Cursor albo dowolny klient MCP może generować dźwięk i wrzucać pliki prosto do twojego projektu. Uruchom aplikację, a potem wpisz:",
    connect: "Podłącz agenta",
    reference: "Dokumentacja API i MCP",
    skills: "Albo zleć mu całą robotę. Mirli ma trzy skille agenta dla Claude Code, więc jedno zdanie w rodzaju „dodaj dźwięk do mojej gry” daje listę potrzebnych dźwięków, a każdy z nich zostaje wygenerowany i podpięty. Ty sprawdzasz, co zrobił. <watch>Zobacz, jak Claude Code robi to w grze w Godot</watch>.",
  },
  compare: {
    eyebrow: "Porównanie",
    title: "Mirli czy usługa w chmurze",
    body: "Otwarte modele oddają część powtarzalności w zamian za pełną kontrolę.",
    hosted: "W chmurze (ElevenLabs, Suno i podobne)",
    rows: {
      runsOn: ["Działa na", "Ich GPU", "Twoim komputerze"],
      cost: ["Koszt", "Subskrypcja lub kredyty", "Twój prąd"],
      models: ["Modele", "Zamknięte, dopracowane, powtarzalne", "Otwarte wagi; jakość zależy od modelu"],
      rights: [
        "Prawa do wyników",
        "Ich regulamin",
        "Licencja modelu, który je wygenerował, widoczna od razu",
      ],
      offline: ["Offline", "Nie", "Tak, po pobraniu wag"],
      source: ["Kod źródłowy", "Zamknięty", "MIT"],
    },
    note: "Usługi w chmurze się różnią i zmieniają swoje warunki, więc to porównanie jest ogólne. Jeśli chcesz jednego dopracowanego głosu bez żadnej konfiguracji, usługa w chmurze lepiej się sprawdzi.",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Pytania",
    more: "Więcej w <docs>dokumentacji</docs> i na <models>stronie modeli</models>.",
    items: {
      free: {
        question: "Czy to naprawdę za darmo?",
        answer:
          "Aplikacja jest na licencji MIT. Nie ma konta ani licznika kredytów. Wagi modeli to osobna sprawa: każdy ma własną licencję, kilka zabrania użytku komercyjnego, a licencję widzisz przed pobraniem modelu.",
      },
      gpu: {
        question: "Czy potrzebuję GPU?",
        answer:
          "Kilka GB VRAM wystarcza na zweryfikowane modele, a MiniMax Music 3 potrzebuje około 10 GB. Bez dedykowanego GPU też działa, tylko wolno: klip, który na GPU zajmuje sekundy, na CPU zajmuje minuty.",
      },
      offline: {
        question: "Czy działa offline?",
        answer:
          "Tak, po pobraniu wag. Generowanie odbywa się na twoim komputerze i nic nie jest wysyłane. Jedyne zapytanie, które aplikacja wykonuje sama, to codzienne sprawdzenie nowszej wersji, które wysyła tylko wersję i platformę. Możesz to wyłączyć w ustawieniach.",
      },
      commercial: {
        question: "Czy mogę użyć wygenerowanych dźwięków w projekcie komercyjnym?",
        answer:
          "Decyduje o tym licencja modelu, który zrobił dźwięk, a nie aplikacja. Strona Models pokazuje każdą licencję przed pobraniem, a każdy model, którego licencji nie dało się ustalić, jest traktowany jako niekomercyjny. To nie jest porada prawna: przeczytaj licencję, zanim coś wydasz.",
      },
      mac: {
        question: "Czy działa na Macu?",
        answer:
          "Są instalatory dla Maków z Apple silicon i z Intelem oraz dla Windows 10 i 11. Są też instalatory na Linuksa, jako AppImage lub .deb.",
      },
      models: {
        question: "Jakie modele uruchamia?",
        answer:
          "Cztery są zweryfikowane od początku do końca i włączone domyślnie: Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo i MiniMax Music 3. Kolejne 63 możesz włączyć na stronie Models, a licencję każdego zobaczysz przed pobraniem.",
      },
      renamed: {
        question: "Czy to nie nazywało się Soundbox?",
        answer:
          "Tak. Mirli to dawny Soundbox: ta sama aplikacja pod nową nazwą. Istniejące instalacje, ustawienia i biblioteki działają jak dotąd, a polecenie soundbox, narzędzia MCP soundbox.* i repozytorium na GitHubie na razie zachowują starą nazwę.",
      },
    },
  },
  download: {
    eyebrow: "Pobieranie",
    title: "Pobierz Mirli",
    body: "Jeden instalator na Windows lub macOS. Modele pobierają się w aplikacji, gdy pierwszy raz któryś wybierzesz. Wersje nie są jeszcze podpisane, więc przy pierwszym uruchomieniu system poprosi o potwierdzenie.",
    agentLabel: "Albo zleć instalację agentowi",
    agentPrompt: "Zainstaluj Mirli na tym komputerze i sprawdź, czy działa, według instrukcji",
    readme: "Przeczytaj README",
    guide: "Instrukcja instalacji",
  },
  cloud: {
    eyebrow: "Mirli Cloud · Już wkrótce",
    title: "Nie masz karty graficznej? Skorzystaj z Mirli Cloud",
    body: "Modele uruchamiane za ciebie. Twórz efekty dźwiękowe, muzykę i głosy w przeglądarce albo w aplikacji Mirli i płać tylko za to, co zrobisz. Zapisz się na listę oczekujących, a wyślemy ci jednego maila, gdy wystartujemy.",
    cta: "Zapisz się na listę",
  },
  footer: {
    licenceLead: "Mirli jest na licencji MIT. Wagi modeli nie są.",
    licence:
      "Każdy model ma własną licencję, a kilka zabrania użytku komercyjnego. Mirli pobiera wagi z Hugging Face na twoje polecenie i ich nie rozpowszechnia. To, co możesz zrobić z wygenerowanym dźwiękiem, określa licencja modelu, który go stworzył.",
    label: "Stopka",
    elsewhere: "Gdzie indziej",
    waitlist: "Lista oczekujących Mirli Cloud",
    models: "Modele i licencje",
    api: "API i MCP",
    press: "Materiały prasowe",
    investors: "Inwestorzy",
    privacy: "Prywatność",
    install: "Instalacja",
    guides: "Poradniki",
    elevenlabs: "Alternatywa dla ElevenLabs",
    suno: "Alternatywa dla Suno",
    sfx: "Generator efektów dźwiękowych",
    gameAudio: "Dźwięk do gier",
    games: "Darmowe audio do gier",
    voiceovers: "Synteza mowy i klonowanie",
    languages: "Języki",
  },
};

export default home;
