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
};
