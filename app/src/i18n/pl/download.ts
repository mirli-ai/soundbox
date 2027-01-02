import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Pobierz Mirli za darmo na Windows, macOS i Linux",
    description:
      "Pobierz aplikację Mirli na Windows 10/11, macOS lub Linux. Za darmo, open source, bez konta. Modele pobierasz z poziomu aplikacji.",
  },
  hero: {
    latest: "Najnowsza",
    free: "Za darmo i open source",
    headline: ["Darmowa alternatywa open source", "dla ElevenLabs i Suno"],
    lede: "Efekty dźwiękowe, muzyka i głosy.",
    downloadMirli: "Pobierz Mirli",
    oneInstaller: "Jeden instalator, wszystko w środku",
    everyPlatform: "wszystkie platformy",
    cloud: "nie masz GPU? Mirli Cloud",
  },
  star: "Daj gwiazdkę na GitHubie",
  installers: {
    label: "Instalacja",
    title: "Wybierz platformę",
    body: "Jeden instalator, wszystko w środku. Modele pobierają się z aplikacji, gdy pierwszy raz ich użyjesz. Mirli nazywało się wcześniej Soundbox.",
    yours: "Twój",
    latestRelease: "Najnowsze wydanie",
    windows:
      "Windows może wyświetlić ostrzeżenie, bo instalator nie jest jeszcze podpisany. Wybierz <b>Więcej informacji</b>, a potem <b>Uruchom mimo to</b>.",
    mac:
      "Otwórz plik .dmg i przeciągnij aplikację do folderu <b>Aplikacje</b>. Jest podpisana i poświadczona przez Apple.",
    linux:
      "Używasz Linuksa? <latest>Najnowsze wydanie</latest> ma AppImage i paczkę .deb. Starsze wersje znajdziesz na <releases>stronie wydań</releases>.",
  },
  cloud: {
    soon: "Już wkrótce",
    title: "Nie masz karty graficznej?",
    body: "Mirli Cloud uruchamia modele za ciebie, w przeglądarce albo w aplikacji, a ty płacisz tylko za to, co zrobisz. Zapisz się na listę oczekujących, a wyślemy ci jednego maila, gdy wystartujemy.",
    cta: "Zapisz się na listę",
  },
  proof: {
    label: "W środku",
    title: "Zobacz, jak działa",
    body: "Trzydzieści sekund z aplikacją i bieżące liczby z GitHuba.",
    video:
      "Mirli w trzydzieści sekund: wpisz prompt, posłuchaj efektów dźwiękowych, muzyki i głosów, zmieniaj modele",
    stars: "Gwiazdki na GitHubie",
    downloads: "Łączna liczba pobrań instalatora",
    latestDownloads: "{count} dla {version}",
    forks: "Forki",
    inside: {
      app: "<title>Aplikacja na komputer</title> <rest>i jej lokalny serwer. Nic nie opuszcza twojego komputera.</rest>",
      engine: "<title>audio.cpp</title> <rest>natywny silnik. Bez instalowania Pythona.</rest>",
      mcp: "<title>Serwer MCP</title> <rest>żeby Claude Code i Cursor też mogły robić dźwięki.</rest>",
    },
  },
  outro: {
    title: "Tworzone otwarcie.",
    body: "Przeczytaj kod, zgłoś problem, wyślij pull request. Gwiazdka pomaga kolejnej osobie trafić na projekt.",
    issues: "Zgłoszenia",
  },
  timeline: {
    label:
      "Oś czasu w studiu Mirli: cztery ścieżki wygenerowanych efektów dźwiękowych (podkład ambientowy, kroki, uderzenia drzwi i szkła oraz dwa zaprojektowane risery) ułożone w czasie, a przez nie przesuwa się głowica odtwarzania.",
    window: "Studio: każdy wygenerowany dźwięk na swoim miejscu",
  },
  siteVideo: {
    fallback: "Pobierz wideo",
  },
};

export default download;
