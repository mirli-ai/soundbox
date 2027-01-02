import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Mirli dla deweloperów i agentów AI: serwer MCP, HTTP API i instalacja",
    description:
      "Wszystko, czego agent AI potrzebuje, żeby zainstalować Mirli i nim sterować, na jednej stronie: instalacja na komputerze, w Dockerze i ze źródeł, konfiguracja MCP dla Claude Code, Cursor, VS Code i Codex, każde narzędzie MCP, HTTP API z przykładami curl, zmienne środowiskowe i ograniczenia sprzętowe.",
  },
  hero: {
    eyebrow: "Deweloperzy · dla agentów AI",
    title: "Wszystko, czego agent potrzebuje, żeby uruchomić Mirli",
    summary:
      "Mirli to darmowa aplikacja open source (MIT), która generuje efekty dźwiękowe, muzykę, mowę i sklonowane głosy na twoim komputerze z modeli o otwartych wagach. Inferencja działa lokalnie przez silnik audio.cpp na backendzie NVIDIA, Apple albo CPU, więc nie ma konta, klucza API ani opłat za generowanie. Jeden lokalny proces serwera obsługuje interfejs na komputer i w przeglądarce, HTTP API i serwer MCP, wszystko pod 127.0.0.1:17494, a każdy wynik to plik WAV na dysku z bezwzględną ścieżką.",
    identifiers:
      "Niektóre identyfikatory zachowały starą nazwę i to je wpisujesz: narzędzia MCP to <code>soundbox.*</code>, CLI to <code>soundbox</code>, a obraz to <code>{image}</code>. Zmienne środowiskowe to <code>MIRLI_*</code>; stare nazwy <code>SOUNDBOX_*</code> nadal działają i tylko je czyta wersja 0.5.0 i starsze. Wersja {version}.",
    connect: "Podłącz serwer MCP",
    markdown: "Ta strona jako Markdown",
  },
  facts: [
    { label: "Serwer" },
    { label: "Endpoint MCP", value: "`{url}` (Streamable HTTP)" },
    { label: "Sprawdzenie stanu" },
    {
      label: "Uwierzytelnianie",
      value:
        "Domyślnie brak; serwer nasłuchuje tylko na loopbacku. Ustaw `MIRLI_API_TOKEN`, żeby wymagać `Authorization: Bearer <token>`.",
    },
    { label: "Wynik", value: "Pliki WAV na lokalnym dysku, zwracane jako bezwzględne ścieżki" },
    { label: "Licencja", value: "MIT (aplikacja). Każdy model ma własną licencję." },
    { label: "Obraz Dockera", value: "`{image}:latest` (amd64), `:cuda` dla NVIDIA" },
    { label: "Kod źródłowy" },
  ],
  nav: {
    label: "Na tej stronie",
  },
  sections: {
    install: "Instalacja",
    connect: "Podłączanie serwera MCP",
    tools: "Narzędzia MCP ({count})",
    api: "HTTP API",
    env: "Zmienne środowiskowe",
    limits: "Sprzęt i ograniczenia",
    docs: "Pełna dokumentacja",
  },
  copy: {
    step: "Kopiuj: {title}",
    config: "Kopiuj konfigurację {client}",
    configFile: "Kopiuj plik konfiguracyjny {client}",
  },
  install: {
    intro:
      "Trzy sposoby. Wszystkie kończą się tym samym serwerem pod 127.0.0.1:17494, który jest też serwerem MCP.",
    paths: {
      desktop: {
        title: "Aplikacja na komputer (Windows, macOS)",
        when: "Własny komputer użytkownika z Windows 10/11 x64 albo macOS (Apple silicon lub Intel).",
        steps: [
          "Pobierz instalator dla danego komputera z https://mirli.app/download/ (najnowsze wydanie na GitHubie: `x64-setup.exe`, `aarch64.dmg` albo `x64.dmg`) i go uruchom. Aplikacja ma własne Node i serwer.",
          "Instalator dla Windows nie jest jeszcze podpisany, więc przy pierwszym uruchomieniu pojawia się SmartScreen. Agent nie może tego kliknąć; poproś użytkownika o potwierdzenie. Aplikacja na macOS jest podpisana i poświadczona przez Apple.",
          "Gdy aplikacja jest otwarta, serwer odpowiada pod `127.0.0.1:17494`:",
        ],
      },
      docker: {
        title: "Docker (serwer Linux, NAS, wynajęte GPU)",
        when: "Maszyna bez interfejsu graficznego. Serwer i interfejs webowy w jednym kontenerze, bez aplikacji na komputer. Gotowe obrazy są tylko dla amd64.",
        steps: [
          "Obraz CPU, port wystawiony tylko na loopbacku:",
          "GPU NVIDIA (wymaga NVIDIA Container Toolkit i sterownika obsługującego CUDA 12.9, czyli 575 lub nowszego na GeForce):",
          "Środowisko uruchomieniowe audio.cpp jest już w obrazie. Pobierz model wewnątrz kontenera:",
          "Każde wydanie ma też tag z wersją (`:vX.Y.Z`, `:vX.Y.Z-cuda`). Bez ustawionego `MIRLI_API_TOKEN` nie ma uwierzytelniania, więc nigdy nie wystawiaj `0.0.0.0:17494` bez tokenu albo proxy z uwierzytelnianiem. Dostęp do `/mcp` pod inną nazwą niż localhost wymaga dodania tej nazwy do `MIRLI_ALLOWED_HOSTS`.",
        ],
      },
      source: {
        title: "Ze źródeł (Linux albo dowolny system)",
        when: "Linux na komputerze, praca nad kodem albo arm64. Wymaga Node 22.12+ i gita. CLI nie jest opublikowane w npm.",
        steps: [
          "Sklonuj, zbuduj, zainstaluj środowisko audio.cpp dla tego komputera i uruchom serwer:",
          "`npx mirli` uruchamia serwer na porcie 17494 i serwuje aplikację webową pod tym samym adresem. `npx mirli --help` wypisuje podpolecenia.",
        ],
      },
    },
    rulesTitle: "Zasady dla agenta instalującego Mirli",
    rules: [
      "Najpierw sprawdź sprzęt. `GET /api/health` zwraca `device` (`cuda`, `metal` lub `cpu`), `gpu_name`, `vram_total_mb` i `vram_free_mb`.",
      "Przed pobraniem modelu powiedz, ile kosztuje: `GET /api/models` podaje `vram_estimate_mb`, `license.name` i `license.commercial` (`yes`, `conditional` lub `no`). Poczekaj na zgodę.",
      "Nigdy nie akceptuj licencji modelu w imieniu użytkownika.",
      "Używaj ponownie już zainstalowanych wag; leżą w `~/.mirli/models` i są wspólne dla wszystkich profili.",
      "Nie zmieniaj ustawień sieci ani zapory. Serwer nasłuchuje na loopbacku i nie wymaga otwierania niczego.",
    ],
    walkthrough: "Pełny przewodnik: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "Jeden endpoint, <code>{url}</code>, przez Streamable HTTP, domyślnie bez klucza. Aplikacja albo serwer <code>soundbox</code> musi działać.",
    orIn: "Albo w {where}:",
    source: "Składnia według <docs>dokumentacji {client}</docs>.",
    clients: {
      "claude-code": {
        where: "Uruchom w terminalu",
        note: 'Dodaj `--scope user`, żeby był dostępny w każdym projekcie. Z tokenem dostępu dodaj `--header "Authorization: Bearer <token>"`.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (wszystkie projekty) albo `.cursor/mcp.json` (jeden projekt)",
        install: "Dodaj do Cursor",
      },
      vscode: {
        where: "Uruchom w terminalu",
        file: "`.vscode/mcp.json`",
        install: "Dodaj do VS Code",
      },
      codex: {
        where: "Uruchom w terminalu",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "Uruchom w terminalu",
        file: "`~/.gemini/settings.json` (`httpUrl` to Streamable HTTP; `url` oznaczałoby SSE)",
      },
      zed: {
        where: "`settings.json` w Zed",
      },
      stdio: {
        where: "`claude_desktop_config.json` albo własna konfiguracja MCP klienta",
        note: "Plik konfiguracyjny Claude Desktop przyjmuje serwery stdio, a jego własne konektory łączą się z chmury Anthropic, która nie dosięgnie 127.0.0.1. Mostek stdio przekazuje ruch do działającego serwera i nie wczytuje żadnych modeli. Wymaga kopii źródeł po `npm run build` i bezwzględnej ścieżki, a obsługuje sześć narzędzi: `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound` i `delete_sound`. Do reszty używaj HTTP. `MIRLI_URL` i `MIRLI_API_TOKEN` kierują go na inny serwer.",
      },
    },
    notes: [
      "Serwer MCP działa w głównym procesie Mirli. Nie ma osobnego demona: jeśli działa aplikacja albo serwer `soundbox`, narzędzia są dostępne; jeśli nie, połączenie się nie uda.",
      "URL nie ma ukośnika na końcu.",
      "Nazwa serwera w konfiguracjach powyżej (`soundbox`) to etykieta po stronie klienta; narzędzia nazywają się `soundbox.*` niezależnie od tego, jak go nazwiesz.",
      "Generowanie jest szeregowe: jedno GPU, jedno zadanie naraz. Równoległe wywołania czekają w kolejce. Użyj `variations`, żeby dostać kilka wersji jednego pomysłu.",
      "Wywołania narzędzi czekają, aż dźwięk będzie na dysku, i zwracają bezwzględne ścieżki plików, więc przez MCP nie trzeba odpytywać o identyfikator zadania.",
      "Licencje są osobne dla każdego modelu. `mirli.list_models` zwraca `commercial_use` jako yes, conditional albo no; sprawdź to przed generowaniem do pracy komercyjnej.",
      "Razem z serwerem dostajesz opcjonalne skille dla agentów: `mirli skills install` kopiuje je do `~/.claude/skills/` (`--target cursor` dla `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "Odczytane z kodu serwera podczas budowania, więc ta lista to dokładnie to, co serwer rejestruje. Opisy są tymi, które serwer wysyła modelowi. <code>?</code> oznacza argument opcjonalny. Przewodnik z podziałem na grupy to <reference>dokumentacja MCP</reference>.",
    noArgs: "Bez argumentów.",
  },
  api: {
    intro:
      "Ten sam serwer, bez MCP. Przydaje się w skryptach, silnikach gier i wszystkim, co nie jest klientem MCP.",
    rules: [
      "Bazowy URL `http://127.0.0.1:17494`, JSON na wejściu i wyjściu.",
      "Nagłówek `Host` musi mieć wartość `localhost`, `127.0.0.1` albo `[::1]` (lub nazwę z `MIRLI_ALLOWED_HOSTS`); wszystko inne dostaje `403`. To blokuje DNS rebinding.",
      "`POST`, `PUT`, `PATCH` i `DELETE` pod `/api/` wymagają `Content-Type: application/json` (albo surowego typu audio przy wysyłaniu plików) lub nagłówka `X-Soundbox`, inaczej dostają `403`.",
      "Gdy ustawiony jest `MIRLI_API_TOKEN`, `/api/*`, `/v1/*`, `/mcp`, `/files` i `/artwork` wymagają `Authorization: Bearer <token>`; `GET /api/health` pozostaje otwarte.",
    ],
    examples: [
      {
        title: "Czy działa i na jakim sprzęcie?",
        text: "Wersja, `device` (`cuda`, `metal` lub `cpu`), nazwa GPU, VRAM, wczytany model i długość kolejki. Pozostaje otwarte nawet z ustawionym tokenem.",
      },
      {
        title: "Jakie modele są dostępne?",
        text: "Każdy włączony model ze `status` (`installed`, `loaded`, …), licencją, `max_duration_s` i `vram_estimate_mb`.",
      },
      {
        title: "Pobierz model",
        text: "Zwraca `202 { job_id }`. POST bez treści JSON wymaga nagłówka `X-Soundbox`.",
      },
      {
        title: "Wygeneruj i odbierz WAV w jednym wywołaniu",
        text: "`POST /api/render` uruchamia jedno zadanie, czeka i odpowiada `200 audio/wav`. Treść to treść dla `/api/generate` albo `/api/speak`. `400` przy błędnych danych, `429` przy pełnej kolejce.",
      },
      {
        title: "Dodaj generowanie do kolejki i śledź zadanie",
        text: "`POST /api/generate` zwraca `202 { job_id }`. Odpytuj `GET /api/jobs/{id}` (albo `GET /api/jobs/{id}/events` dla zdarzeń server-sent events), aż `status` będzie `done`, a potem odczytaj `result.sounds`.",
      },
      {
        title: "Znajdź dźwięk i jego plik",
        text: "`GET /api/sounds` przeszukuje bibliotekę; każdy dźwięk ma `path` (bezwzględną) i `duration_s`.",
      },
      {
        title: "Strumieniuj mowę w trakcie generowania",
        text: '`POST /api/speak/stream` wysyła zdarzenia server-sent events z 16-bitowym PCM w base64 albo surowy PCM z `format: "pcm"`. To nie jest zadanie: zajmuje GPU, nigdy nie trafia do kolejki (`409`, gdy GPU jest zajęte), a zamknięcie połączenia je anuluje.',
      },
    ],
    reference: "Wszystkie trasy, z treściami zapytań i odpowiedzi: <link>dokumentacja HTTP API</link>.",
  },
  env: {
    intro: "Odczytane podczas budowania z tabeli na <link>stronie o zmiennych środowiskowych</link>.",
  },
  limits: [
    { label: "GPU NVIDIA", value: "CUDA. Kilka GB VRAM wystarcza na zweryfikowane modele; MiniMax Music 3 potrzebuje około 10 GB." },
    { label: "Apple silicon", value: "Metal, z instalatorami dla Apple silicon i Intela." },
    {
      label: "GPU AMD lub Intel",
      value: "Działa na CPU, chyba że ustawisz `MIRLI_AUDIOCPP_BACKEND=vulkan`. Vulkan nie jest jeszcze potwierdzony na zweryfikowanych modelach.",
    },
    { label: "Bez GPU", value: "Działa, ale wolno: klip, który na GPU zajmuje sekundy, na CPU zajmuje minuty." },
    { label: "Dysk", value: "Wagi modeli mają od jednego do dziesięciu gigabajtów każdy, w `~/.mirli/models`." },
    { label: "Długość klipu", value: "`duration_s` 0.5–300, ograniczone do `max_duration_s` danego modelu (zobacz `mirli.list_models`)." },
    { label: "Współbieżność", value: "Jedno zadanie naraz na jednym GPU; reszta czeka w kolejce. Strumienie nigdy nie trafiają do kolejki i odpowiadają `409`, gdy GPU jest zajęte." },
    { label: "Długie generowanie", value: "`/api/render` trzyma zapytanie otwarte. Za proxy z limitem czasu ~100 s użyj `/api/generate` i śledź zadanie." },
    { label: "Platformy", value: "Instalatory na Windows 10/11 x64, macOS i Linux x64 (AppImage, .deb). Linux arm64 ze źródeł albo przez Dockera. Obrazy Dockera są tylko dla amd64." },
  ],
  docs: {
    items: [
      { label: "Instalacja z agentem kodującym", blurb: "Przewodnik krok po kroku napisany dla agenta." },
      { label: "Instalacja", blurb: "CLI, backendy audio.cpp, modele, Docker, tokeny dostępu, wszystkie zmienne środowiskowe." },
      { label: "Dokumentacja MCP", blurb: "Każde narzędzie z argumentami, mostek stdio, telemetria, skille." },
      { label: "HTTP API", blurb: "Każda trasa, zasady zapytań, kształty zadań i modeli." },
      { label: "Strumieniowanie mowy", blurb: "Strumienie mowy SSE i surowe PCM, z przykładami klientów." },
      { label: "audio.cpp", blurb: "Natywny silnik, jego backendy i jak wybrać właściwy." },
      { label: "Modele", blurb: "Każdy model, który uruchamia, z jego licencją." },
    ],
    filesTitle: "Pliki do odczytu maszynowego",
    files: [
      "Ta sama treść, czysty Markdown.",
      "Wybrana mapa strony dla modeli językowych (llmstxt.org).",
      "Ta strona oraz dokumentacja MCP, API i instalacji w jednym pliku.",
      "Wpis serwera w MCP Registry.",
      "Jak budować, testować i zmieniać kod, dla agentów kodujących.",
    ],
  },
};

export default developers;
