import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Baixe o Mirli para Windows, macOS e Linux | Mirli",
    description:
      "Baixe o app desktop do Mirli para Windows 10/11, macOS ou Linux. Gratuito, de código aberto, sem conta. Os modelos são baixados de dentro do app.",
  },
  hero: {
    latest: "Mais recente",
    free: "Gratuito e de código aberto",
    headline: ["Uma alternativa gratuita e aberta", "ao ElevenLabs e ao Suno"],
    lede: "Efeitos sonoros, música e vozes.",
    downloadMirli: "Baixar o Mirli",
    oneInstaller: "Um instalador, tudo incluído",
    everyPlatform: "todas as plataformas",
    cloud: "sem GPU? Mirli Cloud",
  },
  star: "Dar estrela no GitHub",
  installers: {
    label: "Instalação",
    title: "Escolha sua plataforma",
    body: "Um instalador com tudo incluído. Os modelos são baixados pelo app na primeira vez que você os usa. O Mirli se chamava Soundbox.",
    yours: "O seu",
    latestRelease: "Release mais recente",
    windows:
      "O Windows pode exibir um aviso porque o instalador ainda não é assinado. Escolha <b>Mais informações</b> e depois <b>Executar assim mesmo</b>.",
    mac:
      "Abra o .dmg e arraste o app para <b>Aplicativos</b>. Ele é assinado e autenticado pela Apple.",
    linux:
      "Usa Linux? A <latest>versão mais recente</latest> tem um AppImage e um .deb. Versões anteriores estão na <releases>página de releases</releases>.",
  },
  cloud: {
    soon: "Em breve",
    title: "Sem placa de vídeo?",
    body: "O Mirli Cloud roda os modelos para você, no navegador ou no app, e você paga só pelo que gerar. Entre na lista de espera e mandaremos um único e-mail, quando abrir.",
    cta: "Entrar na lista de espera",
  },
  proof: {
    label: "Na caixa",
    title: "Veja funcionando",
    body: "Trinta segundos do app, com números ao vivo do GitHub.",
    video:
      "O Mirli em trinta segundos: digite um prompt, ouça efeitos sonoros, música e vozes, troque de modelo",
    stars: "Estrelas no GitHub",
    downloads: "Total de downloads do instalador",
    latestDownloads: "{count} da {version}",
    forks: "Forks",
    inside: {
      app: "<title>O app desktop</title> <rest>e seu servidor local. Nada sai da sua máquina.</rest>",
      engine: "<title>audio.cpp</title> <rest>o motor nativo. Sem Python para instalar.</rest>",
      mcp: "<title>Um servidor MCP</title> <rest>para que o Claude Code e o Cursor também criem sons.</rest>",
    },
  },
  outro: {
    title: "Feito às claras.",
    body: "Leia o código, abra uma issue, mande um pull request. Uma estrela ajuda a próxima pessoa a encontrá-lo.",
    issues: "Issues",
  },
  timeline: {
    label:
      "Uma linha do tempo do Studio do Mirli: quatro faixas de efeitos sonoros gerados (uma base de ambiência, passos, impactos de porta e de vidro e dois risers criados) organizadas no tempo enquanto o cursor de reprodução passa por elas.",
    window: "Studio: cada som que você gera, organizado",
  },
  siteVideo: {
    fallback: "Baixar o vídeo",
  },
};

export default download;
