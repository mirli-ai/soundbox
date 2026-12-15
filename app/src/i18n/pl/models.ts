import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "Modele audio z otwartymi wagami: specyfikacje i licencje | Mirli",
    description:
      "Modele audio z otwartymi wagami ({total}) do efektów dźwiękowych, muzyki, mowy i rozdzielania na stemy, uruchamiane lokalnie przez audio.cpp, bez Pythona. Ustalenia licencyjne dla każdego, ze źródłami.",
  },
  title: "Wszystkie modele, które uruchamia Mirli",
  lede: "Mirli nie trenuje modeli. Uruchamia na twoim komputerze, przez audio.cpp, modele z otwartymi wagami stworzone przez innych (jest ich {total}): do efektów dźwiękowych, muzyki, mowy i rozdzielania na stemy. Ta strona zapisuje, co wykazała lektura licencji każdego z nich, z linkiem do każdego sprawdzonego źródła.",
  stats: {
    total: "modele w katalogu",
    listed: "włączone domyślnie; resztę można włączyć",
    nonCommercial: "niekomercyjne: nie możesz sprzedawać tego, co tworzą",
    unconfirmed: "z niepotwierdzoną licencją",
  },
  install: "Zainstaluj Mirli",
  whatIs: "Czym jest Mirli",
  footer:
    "Kategorie: {categories}. Każdy wpis prowadzi do repozytorium i licencji danego modelu. Sprawdź te źródła pierwotne, zanim zaczniesz polegać na tutejszym podsumowaniu.",
  categories: {
    sfx: {
      label: "Efekty dźwiękowe",
      blurb: "Zamiana tekstu na dźwięk: foley, uderzenia, ambienty. Do tego właśnie powstało Mirli.",
    },
    music: {
      label: "Muzyka",
      blurb:
        "Zamiana tekstu na muzykę; część modeli przyjmuje tekst piosenki, część potrafi przedłużyć albo wygenerować na nowo klip, który już masz.",
    },
    voice: {
      label: "Głos",
      blurb:
        "Synteza mowy i konwersja głosu. Licencje są tu najbardziej restrykcyjne w całym katalogu, a pytania o zgodę najpoważniejsze.",
    },
    utility: {
      label: "Narzędzia",
      blurb: "To nie generatory. Biorą dźwięk, który już masz, i rozdzielają go na stemy.",
    },
  },
  status: {
    optIn: {
      label: "Do włączenia",
      title: "Jest w katalogu, ale ukryty, dopóki nie włączysz go w ustawieniach.",
    },
    verified: {
      label: "Uruchomiony u nas",
      title:
        "Ktoś z nas uruchomił ten model od początku do końca w Mirli. To nie jest ocena jakości ani licencji.",
    },
    untested: {
      label: "Nieprzetestowany u nas",
      title: "Skatalogowany na podstawie karty modelu i loadera, ale nigdy u nas nie uruchomiony od początku do końca.",
    },
  },
  licence: {
    yes: { label: "Użytek komercyjny dozwolony", short: "Komercyjnie OK" },
    conditional: { label: "Użytek komercyjny: obowiązują warunki", short: "Warunkowo" },
    no: { label: "Tylko niekomercyjnie", short: "Niekomercyjny" },
    unknown: { label: "Warunki niepotwierdzone", short: "Niepotwierdzona" },
  },
  engine: {
    title: "Każdy model tutaj działa przez audio.cpp",
    about:
      "<repo>audio.cpp</repo> to silnik inferencji w C++ oparty na ggml (dźwiękowy odpowiednik llama.cpp) z backendami CUDA, HIP/ROCm, Metal, Vulkan i CPU. Jest na licencji Apache-2.0 i jest niezależnym projektem, na którym opiera się Mirli.",
    noPython:
      "Praktyczna konsekwencja to cały powód, dla którego ta lista wygląda tak, a nie inaczej: <strong>w ścieżce inferencji nie ma Pythona</strong>. Żadnej przypiętej wersji torcha dla każdego modelu, żadnego virtualenva na model, żadnego wheela CUDA do dopasowania pod sterownik. Jeden natywny program, jeden skwantyzowany plik GGUF na model, a dodanie modelu to wpis w katalogu, a nie nowe drzewo zależności. Tylko dlatego tak długą listę w ogóle da się utrzymać.",
    github: "audio.cpp na GitHubie",
    gguf: "Konwersje GGUF na Hugging Face",
    howMirli: "Jak Mirli z niego korzysta",
  },
  licenceNote:
    "Informacje o licencjach na tych stronach to streszczenia podlinkowanych dokumentów źródłowych, ostatnio sprawdzone {date}. Nie są poradą prawną, a Mirli nie jest powiązane z autorami żadnego modelu: wagi pobierają się z Hugging Face na koncie i warunkach użytkownika. Nazwy firm i modeli wskazują, czyja to praca, i należą do ich właścicieli. Wiążący jest podlinkowany tekst licencji; użytek komercyjny trzeba sprawdzić z nim, dla każdego modelu osobno, zanim cokolwiek zostanie wydane.",
  taglines: {
    "stable-audio-3-sfx":
      "Domyślny model do efektów dźwiękowych: 44,1 kHz stereo, osiem kroków, około 2,5 GB VRAM.",
    "stable-audio-3-small-music":
      "Ten sam loader i rozmiar co model SFX, ale dostrojony do muzyki.",
    "ace-step":
      "Generuje śpiewany wokal. Zdestylowany do próbkowania w kilku krokach i jedyny model z listy, który potrafi przedłużać, robić covery i przemalowywać fragmenty.",
    "minimax-music3":
      "Przyjmuje tekst piosenki, potrzebuje ~10 GB VRAM i jako jedyny wczytuje pakiet pięciu komponentów.",
    "ace-step-base":
      "Model, z którego zdestylowano wersję turbo. Wolniejszy, wymaga wyższego guidance, ma wyższy pułap jakości.",
    "ace-step-xl-turbo": "Rozmiar XL modelu ACE-Step 1.5, nadal osiem kroków na wygenerowanie.",
    "stable-audio-3-medium":
      "Starszy brat modeli Small, 2B: dwa razy więcej VRAM, ten sam loader, ta sama licencja.",
    heartmula: "Generowanie muzyki na licencji Apache-2.0. Jeszcze u nas nie uruchomiony.",
    "minimax-h3":
      "~36 GB VRAM i licencja, która z nazwy wyklucza USA, UE, Wielką Brytanię i Koreę Południową.",
    "htdemucs-sep": "Cztery stemy: wokal, perkusja, bas, reszta. Kod na MIT, wagi tylko do badań.",
    "bs-roformer-sep":
      "Kod referencyjny na MIT. Licencja checkpointu nie jest nigdzie podana u źródła.",
    "mel-band-roformer-sep":
      "Wersja do wydzielania wokalu. Autor oznaczył ją jako MIT, ale tylko w metadanych repozytorium.",
    vibevoice: "Na licencji MIT, do dziesięciu minut mowy.",
    kokoro: "49 wbudowanych głosów, 190 MB do pobrania, Apache-2.0. Bez klonowania.",
    chatterbox: "Czyste MIT, bez limitu przychodów, bez bramki.",
    "fish-audio": "Tylko do badań i użytku niekomercyjnego. Użytek komercyjny wymaga pisemnej umowy.",
    "index-tts2":
      "Repozytorium na Hugging Face nie podaje licencji. Przyjmij, że obowiązuje umowa bilibili.",
    "index-tts2-5": "Użytek komercyjny jest w porządku poniżej 100 mln użytkowników miesięcznie lub 1 mld RMB przychodu.",
    "higgs-audio-tts":
      "Domyślnie niekomercyjny, z wyjątkiem, który pozwala twórcom zarabiać, jeśli podadzą źródło.",
    vevo2: "Kod na MIT, wagi na CC-BY-NC-ND. Uruchamiasz wagi, więc to użytek niekomercyjny.",
    "neutts-2e":
      "Dwa źródła podają dwie różne licencje. Ta strona przyjmuje surowszą: limit przychodów 5 mln USD.",
    "supertonic-3": "~800 MB VRAM, licencja Open RAIL-M z jej ograniczeniami użycia.",
    dramabox: "~21 GB VRAM, limit przychodów 10 mln USD i wyniki, na których nie wolno trenować.",
    omnivoice: "Kod na Apache-2.0, wagi na CC-BY-NC. Niekomercyjny.",
    "seed-vc": "Jedyny wpis z licencją copyleft: GPL-3.0 zarówno na kod, jak i na wagi.",
    rvc: "MIT na kod i wagi. Dołączone komponenty nie były sprawdzane osobno.",
    "miocodec-vc": "~700 MB VRAM. MIT. U źródła to kodek.",
    "confucius4-tts": "Apache-2.0, 14 języków, klonowanie głosu i brak klauzuli o zgodzie.",
    "inflect-micro-v2": "9,36 mln parametrów, ~400 MB, jeden stały syntetyczny głos. Apache-2.0.",
    voxcpm2: "Apache-2.0 na wagi i kod, a karta modelu mówi, że użytek komercyjny jest w porządku.",
    "moss-tts-local": "Większa, 4B połowa pary OpenMOSS. Apache-2.0, ~8,6 GB VRAM.",
    "moss-tts-nano": "100 mln parametrów, ~600 MB VRAM, ta sama licencja Apache-2.0 co starszy brat 4B.",
    miotts: "Apache-2.0 na bazie Apache-2.0, więc bez odziedziczonych ograniczeń.",
    "irodori-tts-500m-v3": "Kompaktowy Irodori: MIT, ~1,5 GB VRAM.",
    "irodori-tts-600m-v3-voicedesign":
      "Opisz głos słowami, bez klipu. MIT, ze znakiem wodnym.",
    "irodori-tts-v4-small": "Najnowszy Irodori, jaki tu mamy. Jego karta wskazuje na nowszy.",
    "dots-tts-soar": "Apache-2.0, bez bramki, jeden z trzech wariantów dots.tts tutaj.",
    "dots-tts-mf": "Apache-2.0, z tekstem licencji podlinkowanym w karcie modelu.",
    "dots-tts-edit": "Jego rodzeństwo jest na Apache-2.0. Ten deklaruje „other” i niczego nie nazywa.",
    "qwen3-tts-0-6b-base": "Mały Qwen3 TTS. Apache-2.0, bez bramki, ~2,5 GB.",
    "qwen3-tts-1-7b-base": "Większy bazowy model Qwen3 TTS. Apache-2.0, bez bramki, ~3,3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "Klonuje głos z nagrania referencyjnego. Apache-2.0, bez klauzuli o zgodzie.",
    "qwen3-tts-1-7b-voicedesign": "Opisz głos tekstem, bez klonowania. Apache-2.0, bez bramki.",
    "pocket-tts":
      "26 nazwanych mówców, wagi na CC-BY-4.0 i osobna licencja na każdy głos.",
    "pocket-tts-german": "Pakiet niemiecki. Ta sama licencja wag, to samo zastrzeżenie dla każdego głosu.",
    "pocket-tts-italian": "Pakiet włoski. Ta sama licencja wag, to samo zastrzeżenie dla każdego głosu.",
    "pocket-tts-portuguese":
      "Pakiet portugalski. Ta sama licencja wag, to samo zastrzeżenie dla każdego głosu.",
    "pocket-tts-spanish": "Pakiet hiszpański. Ta sama licencja wag, to samo zastrzeżenie dla każdego głosu.",
  },
};

export default models;
