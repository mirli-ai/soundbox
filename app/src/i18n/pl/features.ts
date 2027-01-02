/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Będzie w następnej wersji",
    notYet: "W obecnej wersji do pobrania jeszcze tego nie ma.",
    guide: "Przeczytaj poradnik",
    questions: "Pytania",
    more: "Więcej",
    loading: "Wczytywanie",
    failed: "Nie udało się wczytać dźwięku. Spróbuj ponownie.",
  },
  voiceDesign: {
    link: "Opisz głos",
    seo: {
      title: "Projektowanie głosu z AI: opisz i posłuchaj | Mirli",
      description:
        "Napisz, jak ktoś ma brzmieć, i posłuchaj trzech pasujących głosów. Zachowaj ten, który ci się podoba, i używaj go w całym Mirli. Za darmo, open source, na twoim komputerze.",
    },
    title: "Opisz głos",
    lede: "Napisz, jak ktoś ma brzmieć. Mirli przeczyta zdanie trzema różnymi głosami, a ty zachowasz ten, który ci się podoba.",
    demo: "Pięć głosów, o które poprosiliśmy",
    takes: "Jeden opis, trzy wersje",
    take: "Wersja {n}",
    note: "To prawdziwe nagrania z VoxCPM2. Do każdego opisu wybraliśmy jedno z trzech i wyrównaliśmy głośność.",
    steps: {
      title: "Jak to zrobić",
      items: [
        "W Voice Lab otwórz Describe i napisz, jaki ma być wiek, wysokość głosu, tempo i nastrój.",
        "Posłuchaj trzech wersji. Jeśli żadna nie pasuje, zmień słowo i spróbuj ponownie.",
        "Nazwij tę, która ci się podoba, i zapisz ją. Wybierzesz ją wszędzie tam, gdzie Mirli pyta o głos.",
      ],
    },
    questions: [
      {
        question: "Które modele to potrafią?",
        answer:
          "Przetestowaliśmy VoxCPM2. Mówi w 30 językach i dalej czyta głosem, który stworzył. Qwen3 TTS VoiceDesign obsługuje 10 języków, a modele Irodori VoiceDesign są do japońskiego.",
      },
      {
        question: "Czy mogę użyć głosu w czymś, co sprzedaję?",
        answer: "Z VoxCPM2 tak. Ma licencję Apache 2.0, która pozwala na użytek komercyjny. Inne modele mają własne warunki, podane na ich stronach.",
      },
      {
        question: "Czy mój agent do kodowania też to potrafi?",
        answer: "Tak. Służy do tego narzędzie mirli.design_voice przez MCP albo POST /api/voices/design, jeśli piszesz własny kod.",
      },
    ],
    links: { voices: "Posłuchaj wbudowanych głosów" },
  },
  loops: {
    link: "Płynne pętle",
    seo: {
      title: "Płynne pętle efektów dźwiękowych i tła | Mirli",
      description:
        "Twórz dźwięki deszczu, silnika i pomieszczeń, które powtarzają się bez przerwy. Porównaj pętlę ze zwykłym nagraniem, a potem zrób własne za darmo na swoim komputerze.",
    },
    title: "Pętle bez przerwy",
    lede: "Deszcz, silniki, ogień w pokoju obok. Włącz Loop, a koniec dźwięku przejdzie w początek, więc może grać tak długo, jak trzeba.",
    demo: {
      sound: "Dźwięk",
      setting: "Ustawienie pętli",
      on: "Loop włączony",
      off: "Loop wyłączony",
    },
    sounds: {
      campfire: "Ognisko",
      engine: "Maszynownia",
      rain: "Deszcz",
      cave: "Jaskinia",
    },
    note: "Za każdym razem ten sam prompt i oba dźwięki ustawione na powtarzanie. Gdy Loop jest wyłączony, słychać, jak dźwięk cichnie i zaczyna się od nowa.",
    steps: {
      title: "Jak to zrobić",
      items: [
        "Otwórz kartę SFX i opisz dźwięk, który trwa, na przykład wiatr albo maszynę.",
        "Ustaw czas trwania na co najmniej 2 sekundy i kliknij Loop.",
        "Wygeneruj go i kliknij Repeat this sound w odtwarzaczu, żeby usłyszeć, jak się zapętla.",
      ],
    },
    questions: [
      {
        question: "Czy pętla zadziała w moim silniku gry?",
        answer:
          "Plik WAV zawiera punkty pętli, a silniki, które je odczytują, zapętlą go po imporcie. W Godot 4 zostaw przy imporcie Loop Mode na Detect From WAV.",
      },
      {
        question: "Dlaczego pętla ma inną długość, niż chciałem?",
        answer: "Mirli szuka miejsca, w którym koniec najlepiej łączy się z początkiem, więc pętla może wyjść trochę krótsza albo dłuższa. Tutaj poprosiliśmy o 8 sekund deszczu i dostaliśmy 7.",
      },
      {
        question: "Czy mogę zapętlić dźwięk, który już mam?",
        answer: "Tak. Przeciągnij po przebiegu fali i kliknij Set loop, żeby zaznaczyć część, która ma się powtarzać. To tylko ją zaznacza. Nie wygładza łączenia.",
      },
    ],
    links: { sfx: "Przeglądaj efekty dźwiękowe", library: "Darmowa biblioteka dźwięków" },
  },
  mastering: {
    link: "Zrób mastering utworu",
    seo: {
      title: "Darmowy mastering na własnym komputerze | Mirli",
      description:
        "Posłuchaj jednego utworu z trzema masterami, ciepłym, zrównoważonym i jasnym, przy tej samej głośności. Potem zrób mastering swojego miksu na własnym komputerze, bez wysyłania plików.",
    },
    title: "Zrób mastering utworu",
    lede: "Wybierz brzmienie i głośność. Mirli zrobi kopię po masteringu, a twój miks zostanie bez zmian.",
    demo: {
      song: "Piosenka o świetle na ganku",
      version: "Wersja",
    },
    versions: {
      original: { name: "Twój miks", does: "Utwór taki, jak został wygenerowany." },
      warm: { name: "Warm", does: "Pełniejszy dół, łagodniejsza góra, mocniejsza kompresja." },
      balanced: { name: "Balanced", does: "Lekka kompresja i trochę szerokości. Blisko miksu." },
      bright: { name: "Bright", does: "Więcej góry, szerszy obraz, nieco lżejszy dół." },
    },
    note: "Wszystkie cztery grają tu równie głośno, więc porównujesz brzmienie, a nie głośność. Utwór powstał w Mirli z ACE-Step 1.5.",
    steps: {
      title: "Jak to zrobić",
      items: [
        "Otwórz menu dźwięku i wybierz Master.",
        "Wybierz Warm, Balanced albo Bright, a potem głośność: niską, średnią lub wysoką.",
        "Przełączaj się między oryginałem a masterem podczas odtwarzania. W studiu te same opcje są pod Export.",
      ],
    },
    questions: [
      {
        question: "Jaką głośność wybrać?",
        answer:
          "Średnia celuje w -14 LUFS, niska w -16, a wysoka w -11. Niezależnie od wyboru true peak nie przekracza -1 dBTP.",
      },
      {
        question: "Czy to AI?",
        answer: "Nie. To korektor, kompresor, regulacja szerokości stereo i limiter, już ustawione. Wszystko działa na twoim komputerze i nic nie jest wysyłane.",
      },
      {
        question: "Czy to naprawi zły miks?",
        answer: "Nie. Jeśli wokal jest za cichy, najpierw popraw miks. Gotowy utwór możesz rozdzielić na stemy i ustawić ich proporcje od nowa.",
      },
    ],
    links: { stems: "Zmiksuj stemy utworu", music: "Posłuchaj muzyki zrobionej w Mirli" },
  },
  stems: {
    link: "Zmiksuj stemy utworu",
    seo: {
      title: "Mikser stemów: ścisz lub podgłoś wokal | Mirli",
      description:
        "Rozdziel utwór na stemy, a potem ustaw głośność każdego, wycisz go albo odtwórz solo. Wypróbuj mikser na tej stronie. Za darmo, na twoim komputerze.",
    },
    title: "Zmiksuj stemy utworu",
    lede: "Rozdziel utwór, a potem ścisz wokal, wycisz go albo posłuchaj tylko jego. Zapisz miks, kiedy brzmi dobrze.",
    demo: {
      song: "Piosenka o świetle na ganku",
      vocals: "Wokal",
      instrumental: "Podkład",
      volume: "Głośność: {stem}",
      mute: "Wycisz",
      solo: "Solo",
    },
    note: "Ten utwór powstał w Mirli z ACE-Step 1.5, a rozdzieliliśmy go modelem Mel-Band RoFormer.",
    steps: {
      title: "Jak to zrobić",
      items: [
        "Otwórz utwór i kliknij Split into stems.",
        "W sekcji Stems włącz odtwarzanie i ustaw głośność, wyciszenie i solo każdego stemu.",
        "Kliknij Save this mix, żeby dostać nowy dźwięk, albo Download stems, żeby pobrać zip ze wszystkimi częściami.",
      ],
    },
    questions: [
      {
        question: "Co mogę zrobić w obecnej wersji?",
        answer: "Rozdziela utwór i odtwarza stemy razem, a każdy można wyciszyć. Nowe są głośność, solo, zapisywanie miksu i pobieranie pliku zip.",
      },
      {
        question: "Ile stemów dostanę?",
        answer:
          "To zależy od modelu. Mel-Band RoFormer oddziela wokal od całej reszty. HTDemucs daje wokal, perkusję, bas i resztę, ale jego wagi są tylko do badań.",
      },
      {
        question: "Czy mogę użyć dowolnego utworu?",
        answer: "Użyj własnego albo takiego, na który masz zgodę. Rozdzielenie utworu nie daje ci do niego żadnych praw.",
      },
    ],
    links: { splitter: "Darmowy podział na środek i boki w przeglądarce", mastering: "Zrób mastering utworu" },
  },
  gameExport: {
    link: "Eksport do silników gier",
    seo: {
      title: "Eksport dźwięków do Godot, Unity i Unreal | Mirli",
      description:
        "Posłuchaj czterech dźwięków z gry, zobacz, jak Mirli eksportuje je do Godot, Unity, Unreal, na strony i na telefony, i pobierz pliki do własnego projektu.",
    },
    title: "Dźwięki gotowe dla twojego silnika",
    lede: "Wybierz silnik, a Mirli wyeksportuje dźwięki w formacie, który dobrze importuje, z pasującymi nazwami plików. Pobierz paczkę i wypróbuj ją w swoim projekcie.",
    demo: {
      preset: "Ustawienie eksportu",
      web: "Strona WWW",
      mobile: "Telefon",
      mono: "mono",
      stereo: "kanały jak w oryginale",
      ffmpeg: "wymaga ffmpeg",
      download: "Pobierz pliki: {preset}",
    },
    note: "Każdy zip to dokładnie to, co wyeksportowało Mirli, razem z plikiem manifest.json, który wymienia wszystkie pliki. Dźwięki zrobiliśmy w Stable Audio 3.",
    steps: {
      title: "Jak to zrobić",
      items: [
        "W bibliotece zawęź listę do dźwięków, których potrzebujesz, i kliknij Export.",
        "Wybierz gotowe ustawienie i zmień, co chcesz.",
        "Kliknij Export. Pliki trafią razem do jednego nowego folderu.",
      ],
    },
    questions: [
      {
        question: "Skąd biorą się te ustawienia?",
        answer:
          "Głównie z instrukcji samych silników. Ta od Godot radzi używać WAV do krótkich efektów i mówi, że większość może być mono, a ta od Unreal zaleca pliki 16-bitowe.",
      },
      {
        question: "Czy mogę zmienić gotowe ustawienie?",
        answer: "Tak. Zmień opcje w oknie eksportu i zapisz je jako własne ustawienie.",
      },
      {
        question: "A muzyka?",
        answer: "Dla muzyki jest drugie ustawienie Godot. Zapisuje OGG Vorbis i zostawia utwory stereo w stereo.",
      },
      {
        question: "Czy muszę coś jeszcze zainstalować?",
        answer: "Tylko do plików MP3 i OGG, czyli ustawień Strona WWW, Telefon i muzyki do Godot. Mirli zapisuje je przez ffmpeg, którego nie zawiera. WAV działa od razu.",
      },
      {
        question: "Czy moje pętle nadal będą się zapętlać?",
        answer: "Wyeksportowane pliki nie zachowują punktów pętli. Jeśli potrzebujesz pętli, pobierz plik WAV dźwięku z biblioteki.",
      },
    ],
    links: { loops: "Zrób płynną pętlę", games: "Mirli dla twórców gier" },
  },
};
