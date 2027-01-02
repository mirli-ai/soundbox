/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "Chega na próxima versão",
    notYet: "O download atual ainda não tem isso.",
    guide: "Ler o guia",
    questions: "Perguntas",
    more: "Mais",
    loading: "Carregando",
    failed: "Não foi possível carregar o som. Tente de novo.",
  },
  voiceDesign: {
    link: "Descreva uma voz",
    seo: {
      title: "Criar voz com IA: descreva e ouça | Mirli",
      description:
        "Escreva como alguém deve soar e ouça três vozes que combinam. Fique com a que você gostar e use em todo o Mirli. Grátis, de código aberto, no seu computador.",
    },
    title: "Descreva uma voz",
    lede: "Escreva como alguém deve soar. O Mirli lê uma frase com três vozes diferentes, e você fica com a que gostar.",
    demo: "Cinco vozes que pedimos",
    takes: "Uma descrição, três takes",
    take: "Take {n}",
    note: "São takes reais do VoxCPM2. Escolhemos um de três para cada descrição e igualamos o volume.",
    steps: {
      title: "Como criar uma",
      items: [
        "No Voice Lab, abra Describe e escreva a idade, o tom, o ritmo e o clima que você quer.",
        "Ouça os três takes. Se nenhum servir, mude uma palavra e tente de novo.",
        "Dê um nome ao que você gostou e salve. Você pode escolher essa voz sempre que o Mirli pedir uma.",
      ],
    },
    questions: [
      {
        question: "Quais modelos fazem isso?",
        answer:
          "O que testamos é o VoxCPM2. Ele fala 30 idiomas e continua lendo com a voz que criou. O Qwen3 TTS VoiceDesign cobre 10 idiomas, e os modelos Irodori VoiceDesign são para japonês.",
      },
      {
        question: "Posso usar a voz em algo que eu venda?",
        answer: "Com o VoxCPM2, sim. A licença é Apache 2.0, que permite uso comercial. Outros modelos têm as próprias condições, listadas na página de cada um.",
      },
      {
        question: "Meu agente de programação consegue fazer isso?",
        answer: "Sim. É a ferramenta mirli.design_voice via MCP, ou POST /api/voices/design se você escreve o próprio código.",
      },
    ],
    links: { voices: "Ouça as vozes incluídas" },
  },
  loops: {
    link: "Loops sem emenda",
    seo: {
      title: "Loops sem emenda de efeitos sonoros e ambiente | Mirli",
      description:
        "Crie sons de chuva, motor e ambiente que se repetem sem pausa. Ouça um loop ao lado de um take comum e faça os seus de graça no seu computador.",
    },
    title: "Loops sem emenda",
    lede: "Chuva, motores, uma lareira no cômodo ao lado. Ative o Loop e o fim do som volta para o começo, então ele pode tocar pelo tempo que você precisar.",
    demo: {
      sound: "Som",
      setting: "Opção de loop",
      on: "Loop ligado",
      off: "Loop desligado",
    },
    sounds: {
      campfire: "Fogueira",
      engine: "Casa de máquinas",
      rain: "Chuva",
      cave: "Caverna",
    },
    note: "O mesmo prompt nos dois casos, e os dois repetindo. Com o Loop desligado, dá para ouvir o som sumir e começar de novo.",
    steps: {
      title: "Como criar um",
      items: [
        "Abra a aba SFX e descreva um som contínuo, como vento ou uma máquina.",
        "Defina uma duração de 2 segundos ou mais e clique em Loop.",
        "Gere o som e clique em Repeat this sound no player para ouvir ele girar.",
      ],
    },
    questions: [
      {
        question: "O loop funciona na minha engine?",
        answer:
          "O arquivo WAV leva os pontos de loop, e as engines que leem esses pontos repetem o som ao importar. No Godot 4, deixe o Loop Mode da importação em Detect From WAV.",
      },
      {
        question: "Por que meu loop não tem a duração que pedi?",
        answer: "O Mirli procura o ponto em que o fim combina melhor com o começo, então ele pode ficar um pouco mais curto ou mais longo. Aqui pedimos 8 segundos de chuva e saíram 7.",
      },
      {
        question: "Posso fazer um loop com um som que já tenho?",
        answer: "Sim. Arraste sobre a forma de onda e clique em Set loop para marcar a parte que se repete. Isso só marca. Não suaviza a emenda.",
      },
    ],
    links: { sfx: "Explorar efeitos sonoros", library: "Biblioteca de sons grátis" },
  },
  mastering: {
    link: "Masterizar uma música",
    seo: {
      title: "Masterização grátis no seu computador | Mirli",
      description:
        "Ouça uma música com três masters, quente, equilibrado e brilhante, todos no mesmo volume. Depois masterize a sua mix no seu computador, sem enviar nada.",
    },
    title: "Masterize uma música",
    lede: "Escolha um som e o volume que você quer. O Mirli faz uma cópia masterizada e não mexe na sua mix.",
    demo: {
      song: "Música da luz da varanda",
      version: "Versão",
    },
    versions: {
      original: { name: "Sua mix", does: "A música como foi gerada." },
      warm: { name: "Warm", does: "Graves mais cheios, agudos mais suaves, compressão mais firme." },
      balanced: { name: "Balanced", does: "Compressão leve e um pouco de largura. Perto da mix." },
      bright: { name: "Bright", does: "Mais agudos, imagem mais ampla, graves um pouco mais magros." },
    },
    note: "Aqui as quatro tocam no mesmo volume, para você comparar o som e não a altura. Fizemos a música no Mirli com o ACE-Step 1.5.",
    steps: {
      title: "Como fazer",
      items: [
        "Abra o menu de um som e escolha Master.",
        "Escolha Warm, Balanced ou Bright e depois o volume: baixo, médio ou alto.",
        "Alterne entre o original e o master enquanto tocam. O estúdio tem as mesmas opções em Export.",
      ],
    },
    questions: [
      {
        question: "Que volume devo usar?",
        answer:
          "O médio mira em -14 LUFS, o baixo em -16 e o alto em -11. Seja qual for a escolha, o true peak fica em -1 dBTP ou abaixo.",
      },
      {
        question: "É IA?",
        answer: "Não. É um equalizador, um compressor, um controle de largura estéreo e um limiter, já ajustados. Roda no seu computador e nada é enviado.",
      },
      {
        question: "Conserta uma mix ruim?",
        answer: "Não. Se a voz estiver baixa demais, mude a mix primeiro. Se a música já estiver pronta, você pode separar em stems e equilibrar de novo.",
      },
    ],
    links: { stems: "Mixar os stems de uma música", music: "Ouça músicas feitas no Mirli" },
  },
  stems: {
    link: "Mixar os stems de uma música",
    seo: {
      title: "Mixer de stems: aumente ou abaixe a voz | Mirli",
      description:
        "Separe uma música em stems e ajuste o volume de cada um, silencie ou ouça sozinho. Teste o mixer nesta página. Grátis, no seu computador.",
    },
    title: "Mixe os stems de uma música",
    lede: "Separe uma música e abaixe a voz, silencie ou ouça só ela. Salve a mix quando estiver boa.",
    demo: {
      song: "Música da luz da varanda",
      vocals: "Voz",
      instrumental: "Instrumental",
      volume: "Volume: {stem}",
      mute: "Mudo",
      solo: "Solo",
    },
    note: "Fizemos esta música no Mirli com o ACE-Step 1.5 e separamos com o Mel-Band RoFormer.",
    steps: {
      title: "Como fazer",
      items: [
        "Abra uma faixa e clique em Split into stems.",
        "Em Stems, aperte o play e ajuste volume, mudo e solo de cada um.",
        "Clique em Save this mix para criar um som novo, ou em Download stems para um zip com todas as partes.",
      ],
    },
    questions: [
      {
        question: "O que dá para fazer na versão atual?",
        answer: "Ela separa uma música e toca os stems juntos, com um botão de mudo para cada um. As novidades são volume, solo, salvar a mix e baixar o zip.",
      },
      {
        question: "Quantos stems eu recebo?",
        answer:
          "Depende do modelo. O Mel-Band RoFormer separa a voz e todo o resto. O HTDemucs entrega voz, bateria, baixo e outros, mas os pesos dele são só para pesquisa.",
      },
      {
        question: "Posso usar qualquer música?",
        answer: "Use uma sua ou uma que você tenha permissão para trabalhar. Separar uma música não dá nenhum direito sobre ela.",
      },
    ],
    links: { splitter: "Separador de centro e lados grátis no navegador", mastering: "Masterizar uma música" },
  },
  gameExport: {
    link: "Exportar para engines de jogo",
    seo: {
      title: "Exporte sons para Godot, Unity e Unreal | Mirli",
      description:
        "Ouça quatro sons de jogo, veja como o Mirli exporta cada um para Godot, Unity, Unreal, web e celular, e baixe os arquivos para testar no seu projeto.",
    },
    title: "Sons prontos para a sua engine",
    lede: "Escolha uma engine e o Mirli exporta seus sons em um formato que ela importa bem, com nomes de arquivo no mesmo estilo. Baixe um pacote e teste no seu projeto.",
    demo: {
      preset: "Predefinição de exportação",
      web: "Web",
      mobile: "Celular",
      mono: "mono",
      stereo: "mesmos canais do original",
      ffmpeg: "precisa do ffmpeg",
      download: "Baixar os arquivos de {preset}",
    },
    note: "Cada zip é exatamente o que o Mirli exportou, com um manifest.json que lista todos os arquivos. Fizemos os sons com o Stable Audio 3.",
    steps: {
      title: "Como fazer",
      items: [
        "Na biblioteca, filtre a lista até ficar só com os sons que você quer e clique em Export.",
        "Escolha uma predefinição e mude o que quiser.",
        "Clique em Export. Os arquivos ficam juntos em uma pasta nova.",
      ],
    },
    questions: [
      {
        question: "De onde vêm os ajustes?",
        answer:
          "Na maior parte, dos manuais das próprias engines. O do Godot sugere WAV para efeitos curtos e diz que a maioria pode ser mono, e o do Unreal recomenda arquivos de 16 bits.",
      },
      {
        question: "Posso mudar uma predefinição?",
        answer: "Sim. Mude os ajustes na janela de exportação e salve como a sua própria predefinição.",
      },
      {
        question: "E para música?",
        answer: "Existe uma segunda predefinição do Godot para música. Ela grava em OGG Vorbis e mantém as faixas estéreo em estéreo.",
      },
      {
        question: "Preciso instalar mais alguma coisa?",
        answer: "Só para arquivos MP3 e OGG, ou seja, as predefinições Web, Celular e a de música do Godot. O Mirli usa o ffmpeg para criar esses arquivos e não o inclui. WAV funciona direto.",
      },
      {
        question: "Meus loops continuam em loop?",
        answer: "Os arquivos exportados não guardam os pontos de loop. Para um loop, baixe o WAV do som pela biblioteca.",
      },
    ],
    links: { loops: "Criar um loop sem emenda", games: "Mirli para quem faz jogos" },
  },
};
