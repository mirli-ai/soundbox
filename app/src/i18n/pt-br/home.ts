import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title:
      "Mirli: alternativa local e gratuita ao ElevenLabs e ao Suno para efeitos sonoros, música e vozes com IA",
    description:
      "Alternativa gratuita e de código aberto ao ElevenLabs e ao Suno que roda na sua própria GPU: efeitos sonoros com IA, música com letra, texto para fala e clonagem de voz. Sem conta, sem créditos, funciona offline e tem um servidor MCP para o Claude Code e o Cursor.",
  },
  hero: {
    title: "Crie música, efeitos sonoros e vozes com IA",
    lede: "Use modelos abertos no navegador. Sem conta nem créditos.",
    tryWeb: "Testar no navegador",
    desktop: "Baixar Mirli",
    stars: { one: "{count} estrela no GitHub", other: "{count} estrelas no GitHub" },
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "Efeitos sonoros, música e vozes com IA",
    line: "Efeitos sonoros, música e vozes com IA, feitos no seu próprio computador.",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "Efeitos sonoros",
      music: "Música",
      voices: "Vozes",
      audiobooks: "Audiolivros",
      gpu: "Roda na sua GPU",
      offline: "Funciona offline",
      openSource: "Código aberto",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "Organize tudo em uma única linha do tempo",
    body: "Coloque efeitos sonoros, música e falas em uma linha do tempo multipista, adicione efeitos e mixe tudo em um só arquivo.",
    cta: "Conhecer o Studio",
  },
  agents: {
    eyebrow: "Para agentes",
    title: "Deixe seu agente de programação criar os sons",
    body: "O Mirli roda um servidor MCP, então o Claude Code, o Cursor ou qualquer cliente MCP pode gerar áudio e colocar os arquivos direto no seu projeto. Abra o app e rode:",
    connect: "Conectar um agente",
    reference: "Referência da API e do MCP",
    skills: "Ou entregue o trabalho inteiro. O Mirli vem com três skills de agente para o Claude Code, então uma frase como “coloque som no meu jogo” gera a lista dos sons necessários, cada um criado e conectado. Você revisa o que ele fez. <watch>Veja o Claude Code fazer isso em um jogo Godot</watch>.",
  },
  compare: {
    eyebrow: "Comparação",
    title: "Mirli ou um serviço hospedado",
    body: "Modelos abertos trocam consistência por controle.",
    hosted: "Hospedado (ElevenLabs, Suno e similares)",
    rows: {
      runsOn: ["Roda em", "GPUs deles", "Sua máquina"],
      cost: ["Custo", "Assinatura ou créditos", "Sua conta de luz"],
      models: ["Modelos", "Fechados, ajustados, consistentes", "Pesos abertos; a qualidade varia conforme o modelo"],
      rights: [
        "Direitos sobre o resultado",
        "Os termos de serviço deles",
        "A licença do modelo que o gerou, mostrada de antemão",
      ],
      offline: ["Offline", "Não", "Sim, depois que os pesos são baixados"],
      source: ["Código", "Fechado", "MIT"],
    },
    note: "Os serviços hospedados são diferentes entre si e mudam seus termos, então a comparação é geral. Se você quer uma voz já ajustada sem nenhuma configuração, um serviço hospedado atende melhor.",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Perguntas",
    more: "Mais detalhes na <docs>documentação</docs> e na <models>página de modelos</models>.",
    items: {
      free: {
        question: "É gratuito mesmo?",
        answer:
          "O app tem licença MIT. Não há conta nem medidor de créditos. Os pesos dos modelos são outra história: cada um tem a própria licença, vários proíbem uso comercial, e a licença aparece antes de você baixar qualquer um.",
      },
      gpu: {
        question: "Preciso de uma GPU?",
        answer:
          "Alguns GB de VRAM bastam para os modelos verificados, e o MiniMax Music 3 pede cerca de 10 GB. Sem GPU dedicada ele também funciona, só que devagar: um clipe que leva segundos na GPU leva minutos na CPU.",
      },
      offline: {
        question: "Funciona offline?",
        answer:
          "Sim, depois que os pesos são baixados. A geração roda na sua máquina e nada é enviado. A única requisição que ele faz por conta própria é uma verificação diária de nova versão, que envia a versão e a plataforma e mais nada. Você pode desativá-la em Settings.",
      },
      commercial: {
        question: "Posso usar o que ele gera em um projeto comercial?",
        answer:
          "Quem decide isso é a licença do modelo que gerou o som, não o app. A página de modelos mostra cada licença antes do download, e qualquer modelo cuja licença não pôde ser confirmada é tratado como não comercial. Isto não é aconselhamento jurídico: leia a licença antes de publicar.",
      },
      mac: {
        question: "Roda no Mac?",
        answer:
          "Há instaladores para Macs com Apple silicon e Intel, e para Windows 10 e 11. Também há instaladores para Linux, como AppImage ou .deb.",
      },
      models: {
        question: "Quais modelos ele roda?",
        answer:
          "Quatro foram verificados de ponta a ponta e vêm ativados: Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo e MiniMax Music 3. Outros 63 podem ser ativados na página de modelos, e a licença de cada um aparece antes do download.",
      },
      renamed: {
        question: "Isso não se chamava Soundbox?",
        answer:
          "Sim. O Mirli é o antigo Soundbox: o mesmo app com um novo nome. Instalações, configurações e bibliotecas existentes continuam como estavam, e o comando soundbox, as ferramentas MCP soundbox.* e o repositório no GitHub mantêm o nome antigo por enquanto.",
      },
    },
  },
  download: {
    eyebrow: "Download",
    title: "Baixe o Mirli",
    body: "Um instalador para Windows ou macOS. Os modelos são baixados dentro do app na primeira vez que você escolhe um. As versões ainda não são assinadas, então a primeira abertura pede sua confirmação.",
    agentLabel: "Ou deixe seu agente instalar",
    agentPrompt: "Instale o Mirli nesta máquina e confirme que funciona, seguindo",
    readme: "Ler o README",
    guide: "Guia de instalação",
  },
  cloud: {
    eyebrow: "Mirli Cloud · Em breve",
    title: "Sem placa de vídeo? Use o Mirli Cloud",
    body: "Os modelos, rodando para você. Crie efeitos sonoros, música e vozes no navegador ou no app Mirli e pague só pelo que gerar. Entre na lista de espera e mandaremos um único e-mail, quando abrir.",
    cta: "Entrar na lista de espera",
  },
  footer: {
    licenceLead: "O Mirli tem licença MIT. Os pesos dos modelos, não.",
    licence:
      "Cada modelo tem a própria licença, e vários proíbem uso comercial. O Mirli baixa os pesos do Hugging Face quando você pede e não os redistribui. O que você pode fazer com um som gerado é definido pela licença do modelo que o produziu.",
    label: "Rodapé",
    elsewhere: "Em outros lugares",
    waitlist: "Lista de espera do Mirli Cloud",
    models: "Modelos e licenças",
    api: "API e MCP",
    press: "Kit de imprensa",
    investors: "Investidores",
    privacy: "Privacidade",
    install: "Instalação",
    guides: "Guias",
    elevenlabs: "Alternativa ao ElevenLabs",
    suno: "Alternativa ao Suno",
    sfx: "Gerador de efeitos sonoros",
    gameAudio: "Áudio para jogos",
    games: "Áudio grátis para jogos",
    voiceovers: "Texto para fala e clonagem",
    languages: "Idiomas",
  },
};

export default home;
