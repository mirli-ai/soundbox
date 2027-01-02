import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Télécharger Mirli gratuitement pour Windows, macOS et Linux",
    description:
      "Téléchargez l'application de bureau Mirli pour Windows 10/11, macOS ou Linux. Gratuite, open source, sans compte. Les modèles se téléchargent depuis l'application.",
  },
  hero: {
    latest: "Dernière version",
    free: "Gratuit et open source",
    headline: ["Une alternative gratuite et open source", "à ElevenLabs et Suno"],
    lede: "Effets sonores, musique et voix.",
    downloadMirli: "Télécharger Mirli",
    oneInstaller: "Un seul installateur, tout est dedans",
    everyPlatform: "toutes les plateformes",
    cloud: "pas de GPU ? Mirli Cloud",
  },
  star: "Ajouter une étoile sur GitHub",
  installers: {
    label: "Installation",
    title: "Choisissez votre plateforme",
    body: "Un seul installateur qui contient tout. Les modèles se téléchargent depuis l'application la première fois que vous les utilisez. Mirli s'appelait auparavant Soundbox.",
    yours: "Le vôtre",
    latestRelease: "Dernière version",
    windows:
      "Windows peut afficher un avertissement, car l'installateur n'est pas encore signé. Choisissez <b>Informations complémentaires</b>, puis <b>Exécuter quand même</b>.",
    mac:
      "Ouvrez le fichier .dmg et faites glisser l'application dans <b>Applications</b>. Elle est signée et notariée par Apple.",
    linux:
      "Sous Linux ? La <latest>dernière version</latest> propose un AppImage et un .deb. Les versions précédentes sont sur la <releases>page des versions</releases>.",
  },
  cloud: {
    soon: "Bientôt disponible",
    title: "Pas de carte graphique ?",
    body: "Mirli Cloud fait tourner les modèles pour vous, depuis votre navigateur ou l'application, et vous ne payez que ce que vous créez. Inscrivez-vous sur la liste d'attente : nous vous enverrons un seul e-mail, à l'ouverture.",
    cta: "Rejoindre la liste d'attente",
  },
  proof: {
    label: "Dans la boîte",
    title: "Voyez-le à l'œuvre",
    body: "Trente secondes de démonstration de l'application, avec les chiffres de GitHub en direct.",
    video:
      "Mirli en trente secondes : tapez un prompt, écoutez des effets sonores, de la musique et des voix, changez de modèle",
    stars: "Étoiles GitHub",
    downloads: "Total des téléchargements de l'installeur",
    latestDownloads: "{count} pour {version}",
    forks: "Forks",
    inside: {
      app: "<title>L'application de bureau</title> <rest>et son serveur local. Rien ne quitte votre machine.</rest>",
      engine: "<title>audio.cpp</title> <rest>le moteur natif. Aucun Python à installer.</rest>",
      mcp: "<title>Un serveur MCP</title> <rest>pour que Claude Code et Cursor puissent aussi créer des sons.</rest>",
    },
  },
  outro: {
    title: "Développé au grand jour.",
    body: "Lisez le code, ouvrez une issue, envoyez une pull request. Une étoile aide la personne suivante à le trouver.",
    issues: "Issues",
  },
  timeline: {
    label:
      "Une timeline du studio Mirli : quatre pistes d'effets sonores générés (un fond d'ambiance, des bruits de pas, des impacts de porte et de verre, et deux montées conçues sur mesure) placées dans le temps tandis qu'une tête de lecture les parcourt.",
    window: "Studio : chaque son que vous générez, arrangé",
  },
  siteVideo: {
    fallback: "Télécharger la vidéo",
  },
};

export default download;
