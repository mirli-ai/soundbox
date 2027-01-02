import type { toursText } from "../../en/app/tours";
import type { TranslationOf } from "../../messages";

const tours: TranslationOf<typeof toursText> = {
  whatsNew: "Novidades",
  whatsNewCount: "Novidades · {count}",
  walkthroughs: "Tours guiados",
  isNew: "Novo",
  steps: { one: "{count} etapa", many: "{count} de etapas", other: "{count} etapas" },
  take: "Fazer o tour",
  replay: "Rever",
  dialogTitle: "Novidades do Mirli {version}",
  dialogHint: "Tours curtos sobre o que mudou. Você pode fazê-los depois em “Novidades”, na barra lateral.",
  changelog: "Lista completa de mudanças",
  offer: "Novidade: {title}",
  offerHint: {
    one: "{count} etapa curta. Você também a encontra depois em “Novidades”.",
    many: "{count} de etapas curtas. Você também as encontra depois em “Novidades”.",
    other: "{count} etapas curtas. Você também as encontra depois em “Novidades”.",
  },
  progress: "{{current}} de {{total}}",

  trash: {
    title: "“Desfazer” e a lixeira",
    summary: "Excluir não pergunta nada: use “Desfazer” no aviso ou recupere pela lixeira.",
    needs: "Abra a Lixeira para fazer este tour.",
    steps: {
      undo: {
        title: "“Desfazer” em vez de “Tem certeza?”",
        body: "Exclua um som, projeto, voz, livro ou faixa e ele sai na hora, com “Desfazer” no aviso por oito segundos. Ctrl+Z também funciona.",
      },
      header: {
        title: "Lixeira",
        body: "Os sons, sessões e audiolivros que você exclui ficam aqui por 30 dias e depois são excluídos para sempre.",
      },
      list: { title: "O que você excluiu", body: "Com o tempo que resta a cada item." },
      actions: {
        title: "Restaurar ou excluir para sempre",
        body: "“Restaurar” devolve o item ao lugar onde estava. “Excluir para sempre” é a única ação que não pode ser desfeita.",
      },
    },
  },

  qualityCheck: {
    title: "Cada geração é conferida",
    summary:
      "Gerações mudas, estouradas, emboladas ou altas demais são detectadas, e a fala é comparada com o roteiro.",
    needs: "Abra a Biblioteca para fazer este tour.",
    steps: {
      checked: {
        title: "Conferida ao ser criada",
        body: "Ao ser salva, cada geração é analisada em busca de silêncio, estouro e nível excessivo. Um som mudo ou estourado é feito mais uma vez com outra seed.",
      },
      badge: {
        title: "Uma luz vermelha",
        body: "Marca um som que foi reprovado de novo: “Mudo”, “Estourado”, “Embolado” ou “Alto demais”. Passe o cursor sobre ela para ver o que foi encontrado. “Reparar” conserta um som estourado.",
      },
      quiet: {
        title: "Alertas leves não incomodam",
        body: "Um nível alto muitas vezes é o próprio som fazendo o que foi pedido, então não recebe aviso. Os estalos recebem, com “Reparar” ao lado.",
      },
      speech: {
        title: "A fala comparada com o roteiro",
        body: "Com um modelo de transcrição (Qwen3-ASR) instalado, cada fala é comparada com o que você escreveu. Uma fala embolada ganha um segundo take.",
      },
    },
  },

  studioVideo: {
    title: "Sonorize um vídeo",
    summary: "Ponha som em um vídeo no estúdio e exporte.",
    needs: "Crie uma história no estúdio para fazer este tour.",
    steps: {
      add: {
        title: "Solte um vídeo aqui",
        body: "Os quadros aparecem acima das faixas, e o som do vídeo ganha uma faixa. Até 15 minutos e 2 GB.",
      },
      marker: {
        title: "Marque um momento",
        body: "Shift+M marca a posição de reprodução, e os clipes se encaixam nela. “Encontrar cortes”, no painel de vídeo, marca cada novo plano.",
      },
      export: {
        title: "Exporte",
        body: "Salve o vídeo inteiro com o novo som, ou só o trecho que você marcou.",
      },
    },
  },

  describeVoice: {
    title: "Descreva uma voz",
    summary: "Crie uma voz com poucas palavras, sem gravação.",
    needs: "Baixe um modelo de voz por descrição, como o VoxCPM2, para fazer este tour.",
    steps: {
      description: {
        title: "Diga quem é",
        body: "Idade, tom, ritmo e sotaque. Quanto mais exato, mais perto chega.",
      },
      line: {
        title: "Dê uma fala",
        body: "Os três takes leem a mesma fala, para você comparar.",
      },
      generate: {
        title: "Fique com o melhor",
        body: "Ouça os takes, escolha um e dê um nome. Depois ele funciona como qualquer outra voz.",
      },
    },
  },

  manySounds: {
    title: "Muitos sons de uma vez",
    summary: "Mudanças em lote e conjuntos de variações para jogos.",
    needs: "Crie um ou dois sons primeiro e depois abra a Biblioteca para fazer este tour.",
    steps: {
      select: {
        title: "Marque o que precisa",
        body: "Depois exporte os sons, altere todos juntos ou coloque-os em um conjunto.",
      },
      batch: {
        title: "Lote",
        body: "Repare, corte, nivele, converta ou separe até 500 sons, ou uma pasta de arquivos. Os originais ficam como estão.",
      },
      sets: {
        title: "Conjuntos",
        body: "Um conjunto de variações toca um passo diferente a cada vez. Exporte para Godot, Unity ou Unreal.",
      },
    },
  },

  audiobookEditor: {
    title: "O editor de audiolivros",
    summary: "Capítulos, vozes para cada personagem, renderização e exportação.",
    needs: "Comece ou importe um livro, e o tour começa quando ele abrir.",
    steps: {
      chapters: {
        title: "Capítulos",
        body: "Seu livro, capítulo a capítulo. Arraste para reordenar e marque as partes pré-textuais ou pós-textuais para que fiquem no livro sem serem lidas.",
      },
      paragraphs: {
        title: "Parágrafos",
        body: "Cada parágrafo é narrado separadamente. Clique no nome em um parágrafo para mudar quem o lê e clique duas vezes no texto para editá-lo.",
      },
      voices: {
        title: "Narrador e elenco",
        body: "Escolha o narrador aqui e decida entre uma voz para o livro inteiro ou uma voz para cada personagem.",
      },
      cast: {
        title: "Uma voz para cada personagem",
        body: "Detecte quem fala no texto e dê uma voz a cada um. Digite em uma lista de vozes para buscar por nome ou modelo.",
      },
      pronounce: {
        title: "Nomes ditos do jeito certo",
        body: "Adicione um nome ou uma palavra inventada e como se diz. A regra vale em todo lugar em que a palavra aparece no livro.",
      },
      render: {
        title: "Renderizar",
        body: "Narre o livro inteiro ou um capítulo. Você vê quanto tempo vai levar antes de começar e pode pausar.",
      },
      timeline: {
        title: "Linha do tempo",
        body: "O áudio do capítulo, clipe a clipe. A música, a ambiência e os efeitos que você adiciona ficam em faixas próprias sob a narração.",
      },
      export: {
        title: "Exportar",
        body: "Confira os capítulos com os valores de áudio publicados pela ACX e exporte em MP3, M4B com marcadores de capítulo, FLAC ou WAV.",
      },
    },
  },

  audiobookImport: {
    title: "Começar um livro",
    summary: "Importe um manuscrito ou comece por um dos clássicos incluídos.",
    needs: "Abra Audiolivros para fazer este tour.",
    steps: {
      import: {
        title: "Importar um manuscrito",
        body: "EPUB, PDF, Word, OpenDocument, RTF, FB2, texto, Markdown, uma página web ou texto colado. Os capítulos, o título, o autor e a capa são lidos do arquivo.",
      },
      overview: {
        title: "Revise antes de abrir",
        body: "Renomeie, junte, divida ou reordene as seções e deixe de fora páginas de direitos autorais e sumários. Depois escolha um narrador e um modelo.",
      },
      classics: {
        title: "Clássicos",
        body: "O Mirli vem com 42 contos, contos de fadas, novelas e poemas em domínio público. Escolha um e ele abre na mesma revisão, com os poemas mantidos verso a verso.",
      },
      filters: {
        title: "Sua estante",
        body: "Filtre por status, tipo, gênero, duração e idioma e ordene pelo que você editou por último.",
      },
    },
  },

  audiobookBeds: {
    title: "Música e efeitos sob um capítulo",
    summary: "Fundos sonoros que se repetem, têm fade e abaixam sob a narração, e uma paisagem sonora sugerida.",
    needs: "Comece ou importe um livro, e o tour começa quando ele abrir.",
    steps: {
      beds: {
        title: "Fundos sonoros",
        body: "Música, ambiência ou um efeito sob o capítulo que você abriu. Clique no nome de um capítulo, não em um parágrafo, para ver os fundos sonoros dele.",
      },
      bedsAdd: {
        title: "Adicionar um fundo sonoro",
        body: "Da sua biblioteca ou de um prompt. Ele se repete até a duração do capítulo, tem fade e abaixa sob a narração.",
      },
      soundscape: {
        title: "Sugerir paisagem sonora",
        body: "Lê o capítulo e propõe um fundo sonoro para cada cena e um efeito onde o texto menciona um som. Aceite, edite ou recuse cada um.",
      },
      timeline: {
        title: "Faixas próprias",
        body: "Cada fundo sonoro é uma faixa sob a narração na linha do tempo do capítulo.",
      },
      export: {
        title: "Amostras para lojas",
        body: "As amostras da ACX não podem conter música. A janela de exportação avisa onde um fundo sonoro pode não ser adequado e pode deixar os fundos de fora.",
      },
    },
  },

  audiobookAssistant: {
    title: "O assistente no editor de audiolivros",
    summary: "Pergunte sobre o livro ou diga o que mudar. Nada é executado até você aceitar.",
    needs: "Ative o assistente de prompt em Configurações e depois abra um livro.",
    steps: {
      sideAssistant: {
        title: "Assistente",
        body: "Ao lado do inspetor, enquanto o assistente de prompt está ativado.",
      },
      input: {
        title: "Pergunte ou diga o que mudar",
        body: "Dê uma voz a um personagem, adicione uma pronúncia, narre um capítulo, exporte-o. Ele usa as mesmas ferramentas que um agente recebe via MCP.",
      },
      overview: {
        title: "Aceitar, recusar, ajustar",
        body: "Cada etapa aparece em uma linha. As consultas rodam na hora; todo o resto espera por “Aceitar”. As etapas que geram áudio são marcadas, e as que excluem ficam em vermelho.",
      },
      undo: {
        title: "Desfazer",
        body: "“Desfazer” reverte o que pode e diz o que não pode.",
      },
    },
  },

  audiobookExport: {
    title: "Exportação e a verificação ACX",
    summary: "MP3, M4B, FLAC ou WAV, masterizados nos valores da ACX e conferidos capítulo a capítulo.",
    needs: "Comece ou importe um livro, e o tour começa quando ele abrir.",
    steps: {
      export: {
        title: "Exportar",
        body: "MP3 com taxa de bits constante, M4B com marcadores de capítulo e capa, FLAC ou WAV. Um só arquivo, ou um por capítulo com nomes no padrão da ACX.",
      },
      acxPreset: {
        title: "A predefinição ACX",
        body: "Masteriza cada capítulo em mono, 44,1 kHz, com RMS em torno de -20 dB, picos abaixo de -3 dB e room tone nas duas pontas. Capítulos com mais de 120 minutos são divididos.",
      },
      acxCheck: {
        title: "Verificação ACX",
        body: "Aprovado ou reprovado para cada capítulo: RMS, pico, piso de ruído e room tone, com o que mudar quando um é reprovado.",
      },
      extras: {
        title: "Créditos, amostra, legendas",
        body: "Adicione créditos de abertura e finais, recorte uma amostra para lojas e grave legendas SRT ou VTT e texto sincronizado. MP3, M4B e FLAC precisam do ffmpeg.",
      },
    },
  },

  calls: {
    title: "Ligue para o Papai Noel",
    summary: "Ligações de voz ao vivo com personagens. Fica em Ferramentas.",
    needs: "Abra Ligações em Ferramentas para fazer este tour.",
    steps: {
      status: {
        title: "Configure uma vez",
        body: "As ligações precisam do Windows e de uma GPU NVIDIA. Na primeira vez, clique em “Configurar ligações” para baixar os modelos.",
      },
      characters: {
        title: "Escolha para quem ligar",
        body: "O Papai Noel já vem incluído. Clique no telefone em um cartão para ligar e use fones para que o personagem não ouça a própria voz.",
      },
      new: {
        title: "Crie o seu",
        body: "Escreva quem é o personagem e escolha uma das suas vozes.",
      },
    },
  },

  listenShelf: {
    title: "Ouvir",
    summary: "Seus audiolivros em uma estante, com busca e filtros.",
    needs: "Abra Ouvir para fazer este tour.",
    steps: {
      tabs: {
        title: "Criar, Ouvir, Explorar",
        body: "“Criar” é o editor. “Ouvir” toca o que você já narrou, e “Explorar” encontra o que ouvir em seguida.",
      },
      filters: {
        title: "Filtros",
        body: "Gênero, tag, idioma e duração.",
      },
      shelves: {
        title: "Prateleiras",
        body: "Continuar ouvindo, terminados recentemente, todos os livros e uma fileira para cada gênero e série. Abra um livro para ver a página dele.",
      },
      mini: {
        title: "Miniplayer",
        body: "Continua visível enquanto você navega. Volte 15 ou avance 30 segundos, defina um timer para dormir ou abra o player completo.",
      },
    },
  },

  listenPlayer: {
    title: "O player de audiolivros",
    summary: "Texto sincronizado, velocidade, timer para dormir e marcadores.",
    needs: "Narre um capítulo de um livro e depois abra-o em Ouvir.",
    steps: {
      listen: {
        title: "Ouvir",
        body: "Abre o player completo com o texto ao lado. O parágrafo e a palavra que estão sendo lidos ficam destacados; toque em um parágrafo para ouvir a partir dele.",
      },
      preview: {
        title: "Prévia",
        body: "Toca a amostra para lojas do livro.",
      },
      toc: {
        title: "Sumário",
        body: "Comece por qualquer capítulo narrado. O indicador mostra onde você parou.",
      },
      bookmarks: {
        title: "Marcadores e notas",
        body: "Os marcadores que você adiciona enquanto ouve, cada um com uma nota opcional.",
      },
      overview: {
        title: "No player",
        body: "Velocidade de 0,25x a 4x com o tom mantido, timer para dormir, marcadores com notas e teclas de mídia. O livro continua de onde você parou.",
      },
    },
  },

  listenExplore: {
    title: "Explorar",
    summary: "Encontre o que ouvir em seguida entre os seus livros e os clássicos.",
    needs: "Abra Explorar para fazer este tour.",
    steps: {
      header: {
        title: "Explorar",
        body: "Seus livros e os clássicos que você ainda não adicionou, em um só lugar.",
      },
      top: {
        title: "Destaques",
        body: "Alguns para começar. Clique em uma capa para ver os detalhes.",
      },
      add: {
        title: "Adicionar à biblioteca",
        body: "Adiciona um clássico aos seus livros sem sair da página. “Abrir” e “Desfazer” ficam no aviso.",
      },
      collections: {
        title: "Coleções",
        body: "Livros curtos, poemas, contos de fadas, séries e mais, montados com o que você tem.",
      },
    },
  },
};

export default tours;
