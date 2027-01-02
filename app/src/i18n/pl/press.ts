import type { Messages } from "../en";

/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
const press: Messages["press"] = {
  seo: {
    title: "Materiały prasowe | Mirli",
    description:
      "Opisy do cytowania, fakty w pigułce, filmy, zrzuty ekranu i logo dla wszystkich, którzy piszą o Mirli, darmowej aplikacji tworzącej głosy, muzykę i efekty dźwiękowe na twoim własnym komputerze.",
    imageAlt: "Materiały prasowe Mirli",
  },
  hero: {
    eyebrow: "Materiały prasowe",
    title: "Mirli dla wszystkich, którzy o nim piszą lub nagrywają",
    lede: "Wszystko na tej stronie możesz za darmo wykorzystać w materiałach o Mirli, a wzmianka o źródle będzie mile widziana. Liczby pochodzą z README, katalogu modeli i pomiarów na jednym komputerze, a każdy plik poniżej pobiera się bezpośrednio.",
    films: "Filmy",
    facts: "Fakty w pigułce",
    contact: "Kontakt",
  },
  describe: {
    title: "W jednym zdaniu",
    body: "Cytuj dowolny z tych opisów dosłownie. Mirli to jedno słowo, pisane wielką literą M.",
    copy: "Kopiuj",
    line: {
      label: "Jedno zdanie",
      copyLabel: "Kopiuj jedno zdanie",
      text: "Mirli to darmowe studio open source, które tworzy głosy, muzykę i efekty dźwiękowe na twoim własnym komputerze, z otwartych modeli AI, bez konta i bez wysyłania czegokolwiek.",
    },
    short: {
      label: "Krótki akapit",
      copyLabel: "Kopiuj krótki akapit",
      text: "Mirli to darmowa aplikacja na licencji MIT dla Windows, macOS i Linuksa, która tworzy mowę, sklonowane głosy, piosenki z wokalem, utwory instrumentalne i efekty dźwiękowe na twoim własnym komputerze. Uruchamia modele o otwartych wagach offline, przez natywne środowisko uruchomieniowe, więc nie ma Pythona ani konta. Lokalna alternatywa dla ElevenLabs i Suno.",
    },
    paragraph: {
      label: "Długi akapit",
      copyLabel: "Kopiuj długi akapit",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli to darmowa aplikacja open source dla Windows, macOS i Linuksa, która tworzy głosy, muzykę i efekty dźwiękowe na twoim własnym komputerze. Do mowy ma 45 modeli syntezy mowy, osiem gotowych głosów startowych i klonowanie głosu z maksymalnie pięciu krótkich klipów, a przy strumieniowaniu pierwszy dźwięk pojawia się po około 0,2 sekundy na RTX 5080. W muzyce tworzy utwory instrumentalne z promptu stylu albo całe piosenki śpiewane do podanego tekstu, a do tego potrafi przedłużyć utwór, zrobić jego cover w nowym stylu, przemalować fragment albo rozdzielić go na stemy. Wielościeżkowe studio układa głosy, muzykę i efekty na jednej osi czasu, a edytor audiobooków prowadzi od rękopisu do plików gotowych pod ACX, z osobnym głosem dla każdej postaci. Każdy model działa przez audio.cpp, środowisko uruchomieniowe w C++, więc nie trzeba instalować Pythona i nic nie opuszcza komputera. Serwer MCP z narzędziami (jest ich {tools}) pozwala Claude Code, Cursor i innym agentom tworzyć dźwięki prosto w projekcie. Mirli jest na licencji MIT; każdy model pokazuje własną licencję przed pobraniem.",
    },
    about: {
      label: "O Mirli, na koniec artykułu",
      copyLabel: "Kopiuj akapit O Mirli",
      text: "Mirli to darmowe studio dźwięku AI na licencji open source, założone przez Anthony'ego Saviano. Tworzy mowę, muzykę i efekty dźwiękowe z użyciem otwartych modeli na komputerze użytkownika i jest na licencji MIT. Mirli nazywało się wcześniej Soundbox. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Filmy",
    body: "Pięć krótkich filmów, każdy o jednej rzeczy. Używaj ich w całości albo skróconych w materiałach o Mirli, a wzmianka o źródle będzie mile widziana. Każdy to plik MP4 H.264 poniżej 10 MB, który X przyjmuje bez przeróbek.",
    vertical: "Pionowy",
    poster: "Plakat",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Poznaj Mirli",
        goodFor:
          "Przejście przez aplikację, ekran po ekranie: głosy, muzyka, efekty dźwiękowe, oś czasu, audiobooki i agenci. Narratorem jest Atlas.",
      },
      voices: {
        title: "Poznaj obsadę",
        goodFor:
          "Osiem głosów startowych przedstawia się po kolei, każdy jednym zdaniem. Marisol mówi po hiszpańsku.",
      },
      music: {
        title: "Napisz piosenkę",
        goodFor:
          "„Sunday Coat” z naszej strony z muzyką, otwarte w studiu: stemy, efekty, piano roll i gotowy miks.",
      },
      claude: {
        title: "Po prostu poproś Claude'a",
        goodFor:
          "Rozmowa z Claude'em instaluje wtyczkę Mirli i buduje scenę ze Scrooge'em z A Christmas Carol: najpierw głosy, potem dźwięki wokół nich.",
      },
      audiobooks: {
        title: "Od rękopisu do audiobooka",
        goodFor:
          "A Christmas Carol w edytorze książek, czytają narrator, Scrooge i Fred.",
      },
      voicesVertical: {
        title: "Poznaj obsadę (pionowy)",
        goodFor:
          "Szybkie „cześć” od wszystkich ośmiu głosów, zmontowane pod Shorts, Reels i TikToka.",
      },
      musicVertical: {
        title: "Napisz piosenkę (pionowy)",
        goodFor:
          "Refren „Sunday Coat” rozłożony na części i złożony z powrotem w 18 sekund.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Głos",
    lead: "Wpisz kwestię, a Mirli ją przeczyta: jednym z ośmiu głosów startowych, jednym z ponad 50 głosów wbudowanych w modele albo głosem sklonowanym z twoich własnych nagrań. Wszystko działa na twoim komputerze, więc nie ma rachunku za każdy znak ani wysyłania plików.",
    points: [
      "<b>Obsada na start.</b> Osiem głosów czeka w Voice Lab od pierwszego uruchomienia: Juno (konsultantka wsparcia), Atlas (narrator), Sol (przewodnik do snu i skupienia), Pip (opowiada bajki na dobranoc), Marisol (konsjerżka, po hiszpańsku), Wren (postać z gry), Otis (prezenter radiowy) i Dex (agent kodujący). Działają na Kokoro (Apache 2.0) i Chatterbox (MIT). Wren i Otis są sklonowani z nagrań na licencji CC0, więc nie kopiujemy niczyjego prawdziwego głosu.",
      "<b>45 modeli mowy.</b> Między innymi Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS i CosyVoice 3.",
      "<b>Klonowanie.</b> Od jednego do pięciu klipów jednej osoby, nagranych lub wgranych, zapisanych w Voice Lab i dostępnych w całej aplikacji.",
      "<b>Sposób czytania.</b> W modelach, które to oferują, ustawiasz, jak kwestia ma zabrzmieć: przerysowanie w Chatterbox, pisemna wskazówka w Qwen3-TTS, na przykład „szeptem, z napięciem”, emocja w IndexTTS 2. Dla całego scenariusza albo dla pojedynczej kwestii.",
      "<b>Porównywanie głosów.</b> Ta sama kwestia przeczytana od dwóch do czterech głosów, obok siebie.",
      "<b>Scenariusze i sceny.</b> Wklej scenariusz do studia, przypisz głos do każdej kwestii i podłóż pod spód muzykę i efekty.",
      "<b>Mowa strumieniowana.</b> Pierwszy dźwięk po około 0,2 sekundy na RTX 5080 z VoxCPM2, jako server-sent events albo surowe PCM, do dialogów w grach i agentów działających na żywo.",
      "<b>Konwersja głosu.</b> Zachowaj wykonanie z nagrania i zamień mówiącego na jeden ze swoich sklonowanych głosów (RVC, Seed-VC i inne).",
      "<b>Zgoda.</b> Strona klonowania przypomina, że klonowanie cudzego głosu wymaga zgody tej osoby, a licencja każdego modelu decyduje, czy możesz sprzedawać wynik.",
    ],
    film: "Film: Poznaj obsadę",
    shots: "Zrzuty ekranu: Voice Lab, Klonowanie głosu",
  },
  music: {
    title: "Muzyka",
    lead: "Opisz styl i dostań utwór instrumentalny albo dodaj tekst i dostań całą piosenkę, która go śpiewa. Potem pracuj nad nią dalej: wydłuż ją, zrób cover w innym gatunku, popraw jeden fragment albo rozłóż na stemy.",
    points: [
      "<b>Utwory instrumentalne i pętle</b> z promptu stylu, z etykietami instrumentów i polami na tempo i tonację, do czterech wersji naraz.",
      "<b>Piosenki z wokalem</b> z tekstu oznaczonego [verse] i [chorus], na ACE-Step albo MiniMax Music 3. Asystent promptów może naszkicować tekst na podstawie stylu.",
      "<b>Przedłuż</b> utwór nawet do pięciu minut i pokieruj, w którą stronę ma pójść.",
      "<b>Zrób cover</b> utworu w nowym stylu, z suwakiem, który ustala, jak blisko oryginału zostaje.",
      "<b>Przemaluj</b> jeden fragment, a resztę zostaw.",
      "<b>Stemy.</b> Rozdziel dowolny utwór na wokal, perkusję, bas i resztę (HTDemucs, RoFormer), od razu na ścieżki w studiu.",
      "<b>Z MIDI na instrument.</b> Zagraj albo narysuj nuty, opisz instrument („skrzypce solo, ciepłe vibrato”), a model zagra twoją melodię. Darmowe samplowane instrumenty z VSCO 2 Community Edition (CC0).",
      "<b>Modele.</b> ACE-Step 1.5 (Turbo, Base, XL; licencja MIT), Stable Audio 3.0 Small i Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Najpierw posłuchaj.</b> 61 przykładowych utworów na mirli.app/music, każdy z promptem, z którego powstał.",
    ],
    film: "Film: Napisz piosenkę",
    shots: "Zrzut ekranu: Muzyka",
  },
  sfx: {
    title: "Efekty dźwiękowe i biblioteka dźwięków",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Opisz materiał, czynność i przestrzeń, a dostaniesz foley, dźwięki do gier, dźwięki interfejsu i płynnie zapętlone ambienty jako pliki WAV. Każda wersja zachowuje prompt, model i seed, z których powstała, a generacja, która wyjdzie niema albo przesterowana, jest automatycznie robiona od nowa. Jeśli wolisz gotowe dźwięki, na mirli.app/sfx/library czeka biblioteka darmowych dźwięków (liczba dźwięków: {sounds}, liczba grup: {groups}) na licencji Mirli Sound Licence, do użytku komercyjnego i bez obowiązku podawania źródła.",
  },
  studio: {
    title: "Studio i audiobooki",
    body: "Studio to wielościeżkowa oś czasu z rackiem efektów, MIDI i piano rollem, miksem i eksportem. Edytor audiobooków przyjmuje EPUB, PDF, plik Worda, stronę internetową albo jeden z 42 dołączonych klasyków z domeny publicznej, daje każdej postaci głos, poprawia wymowę, dodaje muzykę i ambient, które przyciszają się pod narracją, masteruje każdy rozdział do wartości wymaganych przez ACX i eksportuje do MP3, M4B z rozdziałami, FLAC albo WAV. Książek można słuchać w aplikacji z tekstem podążającym za lektorem, a także wyeksportować je jako samodzielny odtwarzacz internetowy albo kanał podcastu.",
  },
  agents: {
    title: "Dla agentów i programistów",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli uruchamia lokalny serwer MCP z narzędziami (jest ich {tools}), więc Claude Code, Cursor albo dowolny klient MCP może zrobić dźwięk, przeczytać kwestię, zbudować opowieść albo audiobook i zapisać pliki w projekcie. W zestawie są trzy skille agenta, w tym pełne udźwiękowienie gry. Lokalne HTTP API oraz zgodne z OpenAI ścieżki /v1/audio/speech i /v1/audio/transcriptions pozwalają istniejącym narzędziom korzystać z Mirli bez żadnych zmian.",
  },
  audiences: {
    title: "Dla kogo",
    body: "Pięć ujęć tematu, każde z filmem i zrzutami ekranu, które pasują do materiału dla danego odbiorcy.",
    caution:
      "Zanim sprzedasz cokolwiek zrobionego modelem, sprawdź plakietkę licencji. Modele Stable Audio 3.0 są na licencji Stability AI Community, która pozwala na użytek komercyjny przy przychodach poniżej 1 mln USD, a kilka modeli głosu jest tylko do użytku niekomercyjnego.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Twórcy gier",
        body: "Zrób na własnym komputerze każdy dźwięk, którego potrzebuje gra: kroki, drzwi, zbierane przedmioty, kliknięcia interfejsu, zapętlony ambient, motyw do menu i kwestie postaci głosem takim jak Wren. Mowa strumieniuje się w około 0,2 sekundy, co wystarcza do dialogów na żywo, a agent ze skillem udźwiękowienia gry potrafi przygotować zestaw dźwięków i wrzucić je do projektu gry, co pokazuje przykład z Godotem na blogu Mirli.",
        film: "Film: Po prostu poproś Claude'a",
        shots: "Zrzuty ekranu: Agenci, Efekty dźwiękowe",
      },
      video: {
        title: "Youtuberzy i twórcy wideo",
        body: "Lektor, intro, muzyka w tle i efekty dźwiękowe do filmu, bez kredytów, które się kończą, i bez wysyłania czegokolwiek. Czytaj głosem startowym, na przykład Atlasem albo Otisem, albo raz sklonuj własny głos i używaj go w każdym filmie. Każdy model pokazuje plakietkę licencji, więc jeszcze przed publikacją widzisz, czy pozwala na użytek komercyjny.",
        film: "Film: Poznaj Mirli",
        shots: "Zrzut ekranu: Studio",
      },
      audiobooks: {
        title: "Twórcy audiobooków i podcastów",
        body: "Zamień rękopis w gotowy audiobook: narrator i głos dla każdej postaci, wymowa poprawiona raz na całą książkę, muzyka i tło pomieszczenia pod każdym rozdziałem oraz kontrola ACX przed eksportem do M4B albo MP3. Podcasty i słuchowiska dostają to samo studio, a do tego eksport kanału podcastu.",
        film: "Film: Od rękopisu do audiobooka",
        shots: "Zrzuty ekranu: Obsada audiobooka, Kontrola ACX, Listen",
      },
      musicians: {
        title: "Muzycy i autorzy piosenek",
        body: "Naszkicuj piosenkę z tekstu, sprawdź ją w trzech gatunkach, przedłuż wersję, która ci się podoba, i rozdziel ją na stemy, żeby dopracować w studiu. Zagraj melodię na klawiaturze MIDI, a model wykona ją na smyczkach albo instrumentach dętych blaszanych.",
        film: "Film: Napisz piosenkę",
        shots: "Zrzut ekranu: Muzyka",
      },
      developers: {
        title: "Programiści lokalnego AI i agentów",
        body: "Otwarte modele (jest ich {total}) w jednej aplikacji i za jednym API, wszystkie uruchamiane przez natywne środowisko w C++, bez Pythona. Serwer MCP z narzędziami (jest ich {tools}), ścieżki mowy zgodne z OpenAI, Docker dla maszyny bez interfejsu graficznego i instrukcja instalacji, którą agent przejdzie sam.",
        film: "Film: Po prostu poproś Claude'a",
        shots: "Zrzuty ekranu: Modele, Agenci",
      },
    },
  },
  facts: {
    title: "Fakty w pigułce",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Cena", detail: "Za darmo. Bez subskrypcji, kredytów i konta." },
      licence: {
        term: "Licencja",
        detail:
          "Mirli jest na licencji MIT. Wagi każdego modelu mają własną licencję, pokazywaną przed pobraniem, i to ona decyduje, co możesz zrobić z wynikiem.",
      },
      makes: {
        term: "Tworzy",
        detail:
          "Mowę i sklonowane głosy, piosenki z wokalem, utwory instrumentalne, efekty dźwiękowe i pętle ambientu, konwersję głosu, rozdzielanie na stemy, wielościeżkowe miksy i audiobooki.",
      },
      models: {
        term: "Modele",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "Liczba modeli w katalogu: {total}. Zweryfikowane od początku do końca i włączone domyślnie ({verified}): Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3. Kolejne można włączyć (jest ich {optIn}), z czego 45 to modele syntezy mowy.",
      },
      voices: {
        term: "Głosy",
        detail:
          "8 głosów startowych gotowych w Voice Lab, ponad 50 głosów wbudowanych w modele i klonowanie z 1 do 5 klipów.",
      },
      runsOn: {
        term: "Działa na",
        detail:
          "Twoim własnym komputerze, offline po pobraniu modelu. GPU NVIDIA korzystają z CUDA, a Apple silicon z Metal. Bez obsługiwanego GPU działa na CPU, gdzie klip zajmuje minuty zamiast sekund.",
      },
      runtime: {
        term: "Środowisko uruchomieniowe",
        /** `<link>` goes to the audio.cpp repository. */
        detail:
          "<link>audio.cpp</link>, natywne środowisko w C++. Nie trzeba instalować Pythona ani CUDA Toolkit.",
      },
      install: {
        term: "Instalacja",
        detail:
          "Windows 10 i 11 (x64), macOS (Apple silicon i Intel, podpisany i notaryzowany), Linux x64 jako AppImage lub .deb oraz Docker dla serwera bez interfejsu graficznego.",
      },
      agents: {
        term: "Dla agentów",
        detail:
          "Serwer MCP z narzędziami ({tools}), trzy skille agenta (w tym pełne udźwiękowienie gry), lokalne HTTP API oraz ścieżki mowy i transkrypcji zgodne z OpenAI.",
      },
      data: {
        term: "Dane",
        detail:
          "Dźwięk zapisuje się jako pliki WAV w ~/.mirli, a biblioteka to jeden plik SQLite obok nich. Nic nie jest nigdzie wysyłane.",
      },
      formerly: {
        term: "Dawna nazwa",
        detail: "Soundbox. Repozytorium na GitHubie to github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Założyciel", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "Ile trwa generowanie",
    body: "Zmierzone na RTX 5080 (16 GB) z audio.cpp 0.9.2. „Na ciepło” oznacza, że model był już wczytany. Słabsze GPU jest wolniejsze, a na samym CPU ten sam klip zajmuje minuty.",
    request: "Zapytanie",
    model: "Model",
    time: "Czas",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "Efekt dźwiękowy 5 s", time: "1,3 s na ciepło, 11,8 s na zimno" },
      instrumental: { what: "Utwór instrumentalny 10 s", time: "8,0 s" },
      song: { what: "Piosenka z tekstem 15 s", time: "15 s na ciepło, 151 s przy pierwszym wczytaniu" },
      orchestral: { what: "Utwór orkiestrowy 15 s", time: "42 s" },
      speech: { what: "Pierwszy dźwięk strumieniowanej kwestii", time: "około 0,2 s" },
    },
  },
  stills: {
    title: "Zrzuty ekranu i GIF-y",
    body: "Zrobione w działającej aplikacji. Kliknij, żeby otworzyć plik w pełnym rozmiarze.",
    gifs: "GIF-y",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "Strona główna Mirli w ciemnym motywie: skróty do studia, muzyki i efektów dźwiękowych nad ostatnimi dźwiękami",
        caption: "Strona główna ze skrótami do studia, muzyki i efektów dźwiękowych.",
      },
      dashboardLight: {
        alt: "Strona główna Mirli w jasnym motywie: skróty do studia, muzyki i efektów dźwiękowych nad ostatnimi dźwiękami",
        caption: "Strona główna w jasnym motywie.",
      },
      voiceLab: {
        alt: "Voice Lab: zapisane głosy jako karty, sklonowane z klipu lub wbudowane w model, a pod nimi pole do porównania kilku głosów na tym samym zdaniu",
        caption: "Voice Lab, w którym trzymasz głosy startowe, wbudowane i sklonowane.",
      },
      voiceClone: {
        alt: "Klonowanie głosu: pole do wgrania lub nagrania maksymalnie pięciu klipów jednej osoby, licznik czasu klipu oraz pola na nazwę głosu, model i notatki",
        caption: "Sklonuj głos z maksymalnie pięciu klipów jednej osoby.",
      },
      studio: {
        alt: "Studio Mirli: scenariusz obsadzony trzema głosami nad osią czasu z narracją, dialogiem, podkładem muzycznym, ambientem i efektami dźwiękowymi na pięciu ścieżkach",
        caption: "Studio ze scenariuszem obsadzonym trzema głosami nad osią czasu.",
      },
      music: {
        alt: "Strona Music: formularz z modelem, licencją, przełącznikiem tekstu, stylami i tempem obok siedmiu wygenerowanych utworów, z jednym w odtwarzaczu",
        caption: "Strona muzyki przyjmuje prompt stylu albo tekst piosenki.",
      },
      sfx: {
        alt: "Strona SFX: edytor promptu obok jedenastu efektów dźwiękowych z modelami, tagami i długościami",
        caption: "Strona efektów dźwiękowych. Każda wersja zachowuje prompt, model i seed.",
      },
      audiobookCast: {
        alt: "Edytor audiobooków: lista rozdziałów, akapity rozdziału oznaczone tym, kto je czyta, karta Cast z głosem i modelem dla narratora i każdej postaci oraz oś czasu rozdziału",
        caption: "Edytor audiobooków z głosem dla narratora i każdej postaci.",
      },
      audiobookAcx: {
        alt: "Okno eksportu audiobooka z ustawieniem ACX: RMS, szczyt, poziom szumów i tło pomieszczenia każdego rozdziału, z oceną zaliczone lub niezaliczone",
        caption: "Kontrola ACX przed eksportem audiobooka.",
      },
      listenPlayer: {
        alt: "Odtwarzacz Listen na pełnym ekranie: tekst książki z podświetlonym akapitem, który jest właśnie czytany, nad przyciskami odtwarzania",
        caption: "Listen, z tekstem podążającym za lektorem.",
      },
      agents: {
        alt: "Strona Agents: liczba wywołań z dnia, polecenia połączenia do skopiowania i klienty MCP, które się połączyły",
        caption: "Strona agentów pokazuje każdego klienta MCP, który się połączył, i co wywoływał.",
      },
      models: {
        alt: "Strona Models: pakiety Fast, Balanced, Quality i Max, każdy z jednym modelem do efektów dźwiękowych, muzyki i głosu oraz jego rozmiarem",
        caption: "Pakiety modeli instalują po jednym modelu do efektów dźwiękowych, muzyki i głosu.",
      },
      threeModels: {
        alt: "Ten sam prompt i seed wygenerowane przez Stable Audio 3.0 Small Music, MiniMax Music 3 i ACE-Step 1.5 Turbo, ze zmierzonymi czasami generowania na RTX 5080",
        caption: "Ten sam prompt na trzech modelach muzycznych, z czasami generowania.",
      },
    },
  },
  brand: {
    title: "Znak, kolory i krój pisma",
    body: "Znak to litera M narysowana jedną linią pióra, która zaczyna się jak fala dźwiękowa, na zaokrąglonym kafelku. Użyj kafelka, który pasuje do twojego tła, i prosimy: nie zmieniaj kolorów ani nie przerysowuj znaku.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Kafelek Dusk", alt: "Znak Mirli, kafelek Dusk" },
      paper: { label: "Kafelek Paper", alt: "Znak Mirli, kafelek Paper" },
    },
    colours: "Kolory",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "Tło ciemnego motywu: ciepła ciemna szarość, nigdy czysta czerń.",
      paper: "Tło jasnego motywu i tekst w ciemnym motywie.",
      ink: "Tekst na jasnym tle, znak i przyciski.",
      chalk: "Etykiety i tekst drugorzędny w ciemnym motywie.",
      beak: "Tam, gdzie dzieje się dźwięk: głowica odtwarzania, działający model. Kropka albo cienka linia, nigdy tekst.",
    },
    type: "Krój pisma",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display>, wąski krój plakatowy, tylko do znaku, logotypu i tytułów stron; <inter>Inter</inter> do interfejsu i wszystkiego, co czyta się dłużej; oraz <courier>Courier Prime</courier> do etykiet i linii logu pod każdym dźwiękiem. Wszystkie trzy są darmowe na licencji SIL Open Font License.",
  },
  links: {
    title: "Linki",
    items: {
      download: "Pobierz Mirli",
      source: "Kod źródłowy na GitHubie",
      release: "Najnowsze wydanie na GitHubie",
      docs: "Dokumentacja",
      voices: "Głosy",
      music: "Próbki muzyki",
      sfx: "Próbki efektów dźwiękowych",
      sfxLibrary: "Darmowa biblioteka dźwięków",
      studio: "Studio",
      audiobooks: "Audiobooki",
      models: "Modele i licencje",
      mcp: "Serwer MCP",
    },
  },
  contact: {
    title: "Kontakt",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Założycielem Mirli jest Anthony Saviano. W sprawie wywiadów, pytań do recenzji albo pliku w innym formacie napisz na <mail>{email}</mail>. Inwestorzy i partnerzy mogą pisać na <invest>{investorEmail}</invest>.",
    /** While there is no press address yet. */
    issue:
      "W sprawie wywiadów, pytań do recenzji albo pliku w innym formacie <issue>otwórz zgłoszenie na GitHubie</issue>.",
  },
};

export default press;
