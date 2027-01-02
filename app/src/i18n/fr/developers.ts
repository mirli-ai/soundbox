import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Mirli pour les développeurs et les agents IA : serveur MCP, API HTTP et installation",
    description:
      "Tout ce dont un agent IA a besoin pour installer et piloter Mirli, sur une seule page : installation de bureau, Docker et depuis les sources, configuration MCP pour Claude Code, Cursor, VS Code et Codex, tous les outils MCP, l'API HTTP avec curl, les variables d'environnement et les limites matérielles.",
  },
  hero: {
    eyebrow: "Développeurs · pour les agents IA",
    title: "Tout ce qu'il faut à un agent pour faire tourner Mirli",
    summary:
      "Mirli est une application gratuite et open source (MIT) qui génère des effets sonores, de la musique, de la voix et des voix clonées sur votre propre machine à partir de modèles à poids ouverts. L'inférence tourne en local via le moteur audio.cpp sur un backend NVIDIA, Apple ou CPU : pas de compte, pas de clé d'API, pas de coût par génération. Un seul processus serveur local sert l'interface de bureau et web, une API HTTP et un serveur MCP, le tout sur 127.0.0.1:17494, et chaque résultat est un fichier WAV sur le disque avec un chemin absolu.",
    identifiers:
      "Certains identifiants ont gardé l'ancien nom, et c'est celui que vous tapez : les outils MCP sont <code>soundbox.*</code>, la CLI <code>soundbox</code> et l'image <code>{image}</code>. Les variables d'environnement sont <code>MIRLI_*</code> ; les anciens noms <code>SOUNDBOX_*</code> fonctionnent toujours, et ce sont les seuls que lisent les versions 0.5.0 et antérieures. Version {version}.",
    connect: "Connecter le serveur MCP",
    markdown: "Cette page en Markdown",
  },
  facts: [
    { label: "Serveur" },
    { label: "Point d'accès MCP", value: "`{url}` (Streamable HTTP)" },
    { label: "Contrôle d'état" },
    {
      label: "Authentification",
      value:
        "Aucune par défaut ; le serveur n'écoute que sur la boucle locale. Définissez `MIRLI_API_TOKEN` pour exiger `Authorization: Bearer <token>`.",
    },
    { label: "Sortie", value: "Fichiers WAV sur le disque local, renvoyés sous forme de chemins absolus" },
    { label: "Licence", value: "MIT (l'application). Chaque modèle a sa propre licence." },
    { label: "Image Docker", value: "`{image}:latest` (amd64), `:cuda` pour NVIDIA" },
    { label: "Code source" },
  ],
  nav: {
    label: "Sur cette page",
  },
  sections: {
    install: "Installation",
    connect: "Connecter le serveur MCP",
    tools: "Outils MCP ({count})",
    api: "API HTTP",
    env: "Variables d'environnement",
    limits: "Matériel et limites",
    docs: "Documentation complète",
  },
  copy: {
    step: "Copier : {title}",
    config: "Copier la configuration {client}",
    configFile: "Copier le fichier de configuration {client}",
  },
  install: {
    intro:
      "Trois façons de s'y prendre. Toutes aboutissent au même serveur sur 127.0.0.1:17494, qui est aussi le serveur MCP.",
    paths: {
      desktop: {
        title: "Application de bureau (Windows, macOS)",
        when: "La machine Windows 10/11 x64 ou macOS (Apple silicon ou Intel) d'une personne.",
        steps: [
          "Téléchargez l'installateur adapté à la machine depuis https://mirli.app/download/ (la dernière release GitHub : un `x64-setup.exe`, un `aarch64.dmg` ou un `x64.dmg`) et lancez-le. L'application embarque son propre Node et son serveur.",
          "L'installateur Windows n'est pas encore signé, donc le premier lancement affiche SmartScreen. Un agent ne peut pas franchir cet écran ; demandez à la personne de confirmer. L'application macOS est signée et notariée.",
          "Une fois l'application ouverte, le serveur répond sur `127.0.0.1:17494` :",
        ],
      },
      docker: {
        title: "Docker (serveur Linux, NAS, GPU loué)",
        when: "Une machine sans écran. Serveur et interface web dans un seul conteneur, sans application de bureau. Les images précompilées sont uniquement amd64.",
        steps: [
          "Image CPU, port publié uniquement sur la boucle locale :",
          "GPU NVIDIA (nécessite le NVIDIA Container Toolkit et un pilote compatible CUDA 12.9, soit 575 ou plus récent sur GeForce) :",
          "Le runtime audio.cpp est déjà dans l'image. Téléchargez un modèle dans le conteneur :",
          "Chaque release est aussi taguée par version (`:vX.Y.Z`, `:vX.Y.Z-cuda`). Il n'y a pas d'authentification sauf si `MIRLI_API_TOKEN` est défini : ne publiez donc jamais `0.0.0.0:17494` sans jeton ou sans proxy qui authentifie. Pour atteindre `/mcp` par un autre nom que localhost, ce nom doit figurer dans `MIRLI_ALLOWED_HOSTS`.",
        ],
      },
      source: {
        title: "Depuis les sources (Linux, ou tout autre OS)",
        when: "Bureaux Linux, développement, ou arm64. Nécessite Node 22.12+ et git. La CLI n'est pas publiée sur npm.",
        steps: [
          "Clonez, compilez, installez le runtime audio.cpp pour cette machine, et lancez le serveur :",
          "`npx mirli` lance le serveur sur le port 17494 et sert l'application web à la même adresse. `npx mirli --help` liste les sous-commandes.",
        ],
      },
    },
    rulesTitle: "Règles pour un agent qui installe Mirli",
    rules: [
      "Vérifiez d'abord le matériel. `GET /api/health` renvoie `device` (`cuda`, `metal` ou `cpu`), `gpu_name`, `vram_total_mb` et `vram_free_mb`.",
      "Indiquez ce que coûte chaque modèle avant de le télécharger : `GET /api/models` donne `vram_estimate_mb`, `license.name` et `license.commercial` (`yes`, `conditional` ou `no`). Attendez un oui.",
      "N'acceptez jamais la licence d'un modèle au nom de la personne.",
      "Réutilisez les poids déjà installés ; ils se trouvent sous `~/.mirli/models` et sont partagés par tous les profils.",
      "Ne modifiez pas les réglages réseau ni le pare-feu. Le serveur écoute sur la boucle locale et n'a besoin d'aucune ouverture de port.",
    ],
    walkthrough: "Le guide complet : <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "Un seul point d'accès, <code>{url}</code>, en Streamable HTTP, sans clé par défaut. L'application ou le serveur <code>soundbox</code> doit être lancé.",
    orIn: "Ou dans {where} :",
    source: "Syntaxe tirée de la <docs>documentation de {client}</docs>.",
    clients: {
      "claude-code": {
        where: "À lancer dans un terminal",
        note: "Ajoutez `--scope user` pour le rendre disponible dans tous les projets. Avec un jeton d'accès, ajoutez `--header \"Authorization: Bearer <token>\"`.",
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (tous les projets) ou `.cursor/mcp.json` (un seul projet)",
        install: "Ajouter à Cursor",
      },
      vscode: {
        where: "À lancer dans un terminal",
        file: "`.vscode/mcp.json`",
        install: "Ajouter à VS Code",
      },
      codex: {
        where: "À lancer dans un terminal",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "À lancer dans un terminal",
        file: "`~/.gemini/settings.json` (`httpUrl` correspond à Streamable HTTP ; `url` signifierait SSE)",
      },
      zed: {
        where: "Le `settings.json` de Zed",
      },
      stdio: {
        where: "`claude_desktop_config.json`, ou la configuration MCP propre au client",
        note: "Le fichier de configuration de Claude Desktop accepte les serveurs stdio, et ses connecteurs personnalisés se connectent depuis le cloud d'Anthropic, qui ne peut pas joindre 127.0.0.1. Le pont stdio relaie vers le serveur en cours d'exécution et ne charge aucun modèle. Il nécessite une copie des sources après `npm run build` et un chemin absolu, et couvre six outils : `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound` et `delete_sound`. Utilisez HTTP pour le reste. `MIRLI_URL` et `MIRLI_API_TOKEN` le dirigent vers un autre serveur.",
      },
    },
    notes: [
      "Le serveur MCP tourne dans le processus principal de Mirli. Il n'y a pas de démon séparé : si l'application ou le serveur `soundbox` tourne, les outils sont là ; sinon, la connexion échoue.",
      "L'URL n'a pas de barre oblique finale.",
      "Le nom du serveur dans les configurations ci-dessus (`soundbox`) est l'étiquette côté client ; les outils s'appellent `soundbox.*` quel que soit le nom choisi.",
      "La génération est sérialisée : un GPU, une tâche à la fois. Les appels parallèles sont mis en file d'attente. Utilisez `variations` pour obtenir plusieurs prises d'une même idée.",
      "Les appels d'outils bloquent jusqu'à ce que l'audio soit sur le disque et renvoient des chemins de fichiers absolus : aucun identifiant de tâche à interroger via MCP.",
      "Les licences sont propres à chaque modèle. `mirli.list_models` renvoie `commercial_use` avec la valeur yes, conditional ou no ; vérifiez-le avant de générer pour un projet commercial.",
      "Des skills d'agent optionnels sont fournis avec le serveur : `mirli skills install` les copie dans `~/.claude/skills/` (`--target cursor` pour `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "Lue dans le code source du serveur au moment du build : cette liste correspond donc à ce que le serveur enregistre. Les descriptions sont celles que le serveur envoie au modèle. <code>?</code> marque un argument optionnel. La présentation par groupes se trouve dans la <reference>référence MCP</reference>.",
    noArgs: "Aucun argument.",
  },
  api: {
    intro:
      "Le même serveur, sans MCP. Utile depuis des scripts, des moteurs de jeu et tout ce qui n'est pas un client MCP.",
    rules: [
      "URL de base `http://127.0.0.1:17494`, JSON en entrée comme en sortie.",
      "L'en-tête `Host` doit être `localhost`, `127.0.0.1` ou `[::1]` (ou un nom présent dans `MIRLI_ALLOWED_HOSTS`) ; sinon, c'est `403`. Cela bloque le DNS rebinding.",
      "`POST`, `PUT`, `PATCH` et `DELETE` sous `/api/` exigent `Content-Type: application/json` (ou un type audio brut pour les imports) ou un en-tête `X-Soundbox`, sinon ils reçoivent `403`.",
      "Avec `MIRLI_API_TOKEN` défini, `/api/*`, `/v1/*`, `/mcp`, `/files` et `/artwork` exigent `Authorization: Bearer <token>` ; `GET /api/health` reste ouvert.",
    ],
    examples: [
      {
        title: "Est-il lancé, et sur quel matériel ?",
        text: "Version, `device` (`cuda`, `metal` ou `cpu`), nom du GPU, VRAM, modèle chargé et longueur de la file. Reste ouvert même quand un jeton est défini.",
      },
      {
        title: "Quels modèles sont disponibles ?",
        text: "Chaque modèle activé avec `status` (`installed`, `loaded`, …), sa licence, `max_duration_s` et `vram_estimate_mb`.",
      },
      {
        title: "Télécharger un modèle",
        text: "Renvoie `202 { job_id }`. Un POST sans corps JSON nécessite l'en-tête `X-Soundbox`.",
      },
      {
        title: "Générer et récupérer le WAV en un seul appel",
        text: "`POST /api/render` exécute une tâche, attend, et répond `200 audio/wav`. Le corps est celui de `/api/generate` ou de `/api/speak`. `400` en cas d'entrée invalide, `429` quand la file est pleine.",
      },
      {
        title: "Mettre une génération en file et suivre la tâche",
        text: "`POST /api/generate` renvoie `202 { job_id }`. Interrogez `GET /api/jobs/{id}` (ou `GET /api/jobs/{id}/events` pour des server-sent events) jusqu'à ce que `status` vaille `done`, puis lisez `result.sounds`.",
      },
      {
        title: "Trouver un son et son fichier",
        text: "`GET /api/sounds` cherche dans la bibliothèque ; chaque son porte `path` (absolu) et `duration_s`.",
      },
      {
        title: "Diffuser la voix pendant sa génération",
        text: "`POST /api/speak/stream` envoie des server-sent events avec du PCM 16 bits en base64, ou du PCM brut avec `format: \"pcm\"`. Ce n'est pas une tâche : il occupe le GPU, ne passe jamais par la file (`409` s'il est occupé), et fermer la connexion l'annule.",
      },
    ],
    reference: "Chaque route, avec corps et réponses : <link>la référence de l'API HTTP</link>.",
  },
  env: {
    intro: "Lues dans le tableau de la <link>page des variables d'environnement</link> au moment du build.",
  },
  limits: [
    { label: "GPU NVIDIA", value: "CUDA. Quelques Go de VRAM suffisent pour les modèles vérifiés ; MiniMax Music 3 demande environ 10 Go." },
    { label: "Apple silicon", value: "Metal, avec des installateurs pour Apple silicon et Intel." },
    {
      label: "GPU AMD ou Intel",
      value: "Tourne sur le CPU sauf si `MIRLI_AUDIOCPP_BACKEND=vulkan` est défini. Vulkan n'est pas encore confirmé sur les modèles vérifiés.",
    },
    { label: "Sans GPU", value: "Fonctionne, mais lentement : un extrait qui prend quelques secondes sur un GPU prend plusieurs minutes sur le CPU." },
    { label: "Disque", value: "Les poids des modèles pèsent de un à dix gigaoctets chacun, sous `~/.mirli/models`." },
    { label: "Durée d'un extrait", value: "`duration_s` entre 0,5 et 300, limité au `max_duration_s` propre à chaque modèle (voir `mirli.list_models`)." },
    { label: "Concurrence", value: "Une tâche à la fois sur un GPU ; les autres attendent en file. Les flux ne passent jamais par la file et répondent `409` quand le GPU est occupé." },
    { label: "Rendus longs", value: "`/api/render` garde la requête ouverte. Derrière un proxy avec un délai d'expiration d'environ 100 s, utilisez `/api/generate` et suivez la tâche." },
    { label: "Plateformes", value: "Installateurs de bureau pour Windows 10/11 x64, macOS et Linux x64 (AppImage, .deb). Linux arm64 se lance depuis les sources ou avec Docker. Les images Docker sont uniquement amd64." },
  ],
  docs: {
    items: [
      { label: "Installer avec un agent de code", blurb: "Le guide pas à pas écrit pour un agent." },
      { label: "Installation", blurb: "La CLI, les backends audio.cpp, les modèles, Docker, les jetons d'accès, toutes les variables d'environnement." },
      { label: "Référence MCP", blurb: "Chaque outil avec ses arguments, le pont stdio, la télémétrie, les skills." },
      { label: "API HTTP", blurb: "Chaque route, les règles des requêtes, la forme des tâches et des modèles." },
      { label: "Voix en streaming", blurb: "Flux de voix SSE et PCM brut, avec des exemples de clients." },
      { label: "audio.cpp", blurb: "Le moteur natif, ses backends et comment en choisir un." },
      { label: "Modèles", blurb: "Tous les modèles qu'il fait tourner, avec leur licence." },
    ],
    filesTitle: "Fichiers lisibles par machine",
    files: [
      "Le même contenu, en Markdown brut.",
      "Un plan choisi du site pour les modèles de langage (llmstxt.org).",
      "Cette page et la documentation MCP, API et installation dans un seul fichier.",
      "L'entrée du serveur dans le MCP Registry.",
      "Comment compiler, tester et modifier le code, à l'intention des agents de code.",
    ],
  },
};

export default developers;
