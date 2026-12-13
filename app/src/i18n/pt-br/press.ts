import type { Messages } from "../en";

/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
const press: Messages["press"] = {
  seo: {
    title: "Kit de imprensa | Mirli",
    description:
      "Descrições para citar, uma ficha técnica, filmes, capturas de tela e logos para quem for cobrir o Mirli, o app gratuito que cria vozes, música e efeitos sonoros no seu próprio computador.",
    imageAlt: "Kit de imprensa do Mirli",
  },
  hero: {
    eyebrow: "Kit de imprensa",
    title: "Mirli, para quem vai escrever ou gravar sobre ele",
    lede: "Tudo nesta página pode ser usado livremente em matérias sobre o Mirli, e o crédito é bem-vindo. Os números vêm do README, do catálogo de modelos e de medições feitas em uma única máquina, e cada arquivo abaixo é baixado diretamente.",
    films: "Filmes",
    facts: "Ficha técnica",
    contact: "Contato",
  },
  describe: {
    title: "Em uma frase",
    body: "Cite qualquer um destes textos como está. Mirli é uma palavra só, com M maiúsculo.",
    copy: "Copiar",
    line: {
      label: "Uma frase",
      copyLabel: "Copiar a frase",
      text: "O Mirli é um estúdio gratuito e de código aberto que cria vozes, música e efeitos sonoros no seu próprio computador, a partir de modelos de IA abertos, sem conta e sem enviar nada.",
    },
    short: {
      label: "Parágrafo curto",
      copyLabel: "Copiar o parágrafo curto",
      text: "O Mirli é um app gratuito, com licença MIT, para Windows, macOS e Linux, que cria fala, vozes clonadas, canções com vocais, instrumentais e efeitos sonoros no seu próprio computador. Ele roda modelos de pesos abertos offline por um runtime nativo, então não há Python nem conta. Uma alternativa local ao ElevenLabs e ao Suno.",
    },
    paragraph: {
      label: "Parágrafo longo",
      copyLabel: "Copiar o parágrafo longo",
      /** `{tools}` is the MCP tool count. */
      text: "O Mirli é um app gratuito e de código aberto para Windows, macOS e Linux que cria vozes, música e efeitos sonoros no seu próprio computador. Para fala, tem 45 modelos de texto para fala, oito vozes iniciais prontas e clonagem de voz a partir de até cinco clipes curtos, com streaming que entrega o primeiro áudio em cerca de 0,2 segundo em uma RTX 5080. Para música, cria instrumentais a partir de um prompt de estilo ou canções completas que cantam uma letra, e pode estender uma faixa, fazer um cover em outro estilo, repintar um trecho ou separá-la em stems. Um estúdio multipista coloca vozes, música e efeitos em uma só linha do tempo, e um editor de audiolivros leva um manuscrito até arquivos prontos para o ACX, com uma voz para cada personagem. Todos os modelos rodam pelo audio.cpp, um runtime em C++, então não há Python para instalar, e nada sai da máquina. Um servidor MCP com {tools} ferramentas permite que o Claude Code, o Cursor e outros agentes criem sons direto em um projeto. O Mirli tem licença MIT; cada modelo mostra a própria licença antes do download.",
    },
    about: {
      label: "Sobre o Mirli, para o fim de uma matéria",
      copyLabel: "Copiar o parágrafo Sobre o Mirli",
      text: "O Mirli é um estúdio de som com IA, gratuito e de código aberto, fundado por Anthony Saviano. Ele cria fala, música e efeitos sonoros com modelos abertos no computador do próprio usuário e tem licença MIT. O Mirli se chamava Soundbox. mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "Filmes",
    body: "Cinco filmes curtos, uma ideia em cada um. Use-os inteiros ou editados em matérias sobre o Mirli, e o crédito é bem-vindo. Cada um é um MP4 H.264 com menos de 10 MB, que o X aceita do jeito que está.",
    vertical: "Vertical",
    poster: "Pôster",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Conheça o Mirli",
        goodFor:
          "Um passeio pelo app, tela por tela: vozes, música, efeitos sonoros, a linha do tempo, audiolivros e agentes. Narração do Atlas.",
      },
      voices: {
        title: "Conheça o elenco",
        goodFor:
          "As oito vozes iniciais se apresentam, uma frase cada. A Marisol fala espanhol.",
      },
      music: {
        title: "Escreva uma canção",
        goodFor:
          "\"Sunday Coat\", da nossa página de música, aberta no estúdio: stems, efeitos, um piano roll e a mixagem final.",
      },
      claude: {
        title: "É só pedir ao Claude",
        goodFor:
          "Uma conversa com o Claude instala o plugin do Mirli e monta a cena do Scrooge de A Christmas Carol: primeiro as vozes, depois os sons em volta.",
      },
      audiobooks: {
        title: "Do manuscrito ao audiolivro",
        goodFor:
          "A Christmas Carol no editor de livros, lido por um narrador, Scrooge e Fred.",
      },
      voicesVertical: {
        title: "Conheça o elenco (vertical)",
        goodFor:
          "Um oi rápido das oito vozes, editado para Shorts, Reels e TikTok.",
      },
      musicVertical: {
        title: "Escreva uma canção (vertical)",
        goodFor:
          "O refrão de \"Sunday Coat\" desmontado e remontado em 18 segundos.",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "Voz",
    lead: "Digite uma fala e o Mirli a lê, em uma das oito vozes iniciais, em uma das mais de 50 vozes embutidas nos modelos ou em uma voz que você clona das suas próprias gravações. Tudo roda na sua máquina, então não há cobrança por caractere nem upload.",
    points: [
      "<b>Elenco inicial.</b> Oito vozes ficam prontas no Voice Lab desde a primeira vez que o app abre: Juno (atendente de suporte), Atlas (narrador), Sol (guia de sono e foco), Pip (contador de histórias para dormir), Marisol (concierge, em espanhol), Wren (personagem de jogo), Otis (locutor de rádio) e Dex (agente de programação). Elas rodam no Kokoro (Apache 2.0) e no Chatterbox (MIT). Wren e Otis foram clonados de locutores em CC0, então a voz real de ninguém é copiada.",
      "<b>45 modelos de fala.</b> Kokoro, Chatterbox, IndexTTS 2, Fish Audio S2 Pro, VibeVoice, Higgs Audio v3, Qwen3-TTS e CosyVoice 3, entre outros.",
      "<b>Clonagem.</b> De um a cinco clipes de uma mesma pessoa, gravados ou enviados, salvos no Voice Lab e reutilizáveis em qualquer parte do app.",
      '<b>Interpretação.</b> Nos modelos que oferecem isso, defina como a fala é lida: a exageração do Chatterbox, a direção por escrito do Qwen3-TTS, como "sussurrando, tenso", a emoção do IndexTTS 2. Por roteiro ou por fala.',
      "<b>Comparar vozes.</b> Leia a mesma fala em duas a quatro vozes, lado a lado.",
      "<b>Roteiros e cenas.</b> Cole um roteiro no estúdio, escolha uma voz para cada fala e coloque música e efeitos por baixo.",
      "<b>Fala em streaming.</b> Primeiro áudio em cerca de 0,2 segundo em uma RTX 5080 com o VoxCPM2, como server-sent events ou PCM bruto, para diálogos de jogos e agentes ao vivo.",
      "<b>Conversão de voz.</b> Mantenha a interpretação de uma gravação e troque quem fala por uma das suas vozes clonadas (RVC, Seed-VC e outros).",
      "<b>Consentimento.</b> A página de clonagem lembra que clonar outra pessoa exige a permissão dela, e a licença de cada modelo decide se você pode vender o resultado.",
    ],
    film: "Filme: Conheça o elenco",
    shots: "Capturas de tela: Voice Lab, Clonar uma voz",
  },
  music: {
    title: "Música",
    lead: "Descreva um estilo e receba um instrumental, ou junte uma letra e receba uma canção completa que a canta. Depois, continue trabalhando nela: deixe mais longa, faça um cover em outro gênero, refaça um trecho ou separe tudo em stems.",
    points: [
      "<b>Instrumentais e loops</b> a partir de um prompt de estilo, com chips para os instrumentos e campos para andamento e tom, e até quatro versões de uma vez.",
      "<b>Canções com vocais</b> a partir de uma letra marcada com [verse] e [chorus], no ACE-Step ou no MiniMax Music 3. O assistente de prompt pode rascunhar a letra a partir do estilo.",
      "<b>Estenda</b> uma faixa até cinco minutos, guiando para onde ela vai em seguida.",
      "<b>Faça um cover</b> de uma faixa em outro estilo, com um controle para o quanto ela fica próxima da original.",
      "<b>Repinte</b> um trecho e mantenha o resto.",
      "<b>Stems.</b> Separe qualquer faixa em vocais, bateria, baixo e outros (HTDemucs, RoFormer), direto nas faixas do estúdio.",
      '<b>De MIDI para instrumento.</b> Toque ou desenhe as notas, descreva o instrumento ("violino solo, vibrato quente") e o modelo toca a sua melodia. Instrumentos sampleados gratuitos do VSCO 2 Community Edition (CC0).',
      "<b>Modelos.</b> ACE-Step 1.5 (Turbo, Base, XL; licença MIT), Stable Audio 3.0 Small e Medium, MiniMax Music 3, HeartMuLa.",
      "<b>Ouça antes.</b> 61 faixas de exemplo em mirli.app/music, cada uma com o prompt que a gerou.",
    ],
    film: "Filme: Escreva uma canção",
    shots: "Captura de tela: Música",
  },
  sfx: {
    title: "Efeitos sonoros e a biblioteca de sons",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "Descreva o material, a ação e o espaço e receba foley, sons de jogo, sons de interface e loops de ambiência sem emenda, em arquivos WAV. Cada versão guarda o prompt, o modelo e a seed que a geraram, e uma geração que sai muda ou com clipping é refeita automaticamente. Para quem quer sons prontos, mirli.app/sfx/library tem {sounds} sons gratuitos em {groups} grupos sob a Mirli Sound Licence, livres para uso comercial e sem exigir crédito.",
  },
  studio: {
    title: "Estúdio e audiolivros",
    body: "O estúdio é uma linha do tempo multipista com rack de efeitos, MIDI e piano roll, mixagem e exportação. O editor de audiolivros recebe um EPUB, um PDF, um arquivo do Word, uma página da web ou um dos 42 clássicos em domínio público que vêm com o app, dá uma voz a cada personagem, corrige pronúncias, acrescenta música e ambiência que baixam de volume sob a narração, masteriza cada capítulo nos números do ACX e exporta em MP3, M4B com capítulos, FLAC ou WAV. Os livros tocam no app com o texto acompanhando a leitura e podem ser exportados como um player web independente ou um feed de podcast.",
  },
  agents: {
    title: "Para agentes e desenvolvedores",
    /** `{tools}` is the MCP tool count. */
    body: "O Mirli roda um servidor MCP local com {tools} ferramentas, então o Claude Code, o Cursor ou qualquer cliente MCP pode criar um som, dar voz a uma fala, montar uma história ou um audiolivro e salvar os arquivos em um projeto. Três skills de agente vêm junto, incluindo uma passada de som completa para jogos. Uma API HTTP local e as rotas /v1/audio/speech e /v1/audio/transcriptions, compatíveis com a OpenAI, permitem que ferramentas existentes usem o Mirli sem alterações.",
  },
  audiences: {
    title: "Para quem é",
    body: "Cinco ângulos, cada um com o filme e as capturas de tela que combinam com uma matéria voltada para aquele público.",
    caution:
      "Confira o selo de licença antes de vender qualquer coisa feita com um modelo. Os modelos Stable Audio 3.0 estão sob a licença Stability AI Community, que permite uso comercial para quem fatura menos de US$ 1 milhão, e vários modelos de voz são de uso não comercial.",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "Desenvolvedores de jogos",
        body: "Crie na sua própria máquina todos os sons de que um jogo precisa: passos, portas, itens coletados, cliques de interface, ambiência em loop, um tema de menu e falas de personagens em uma voz como a da Wren. A fala sai em streaming em cerca de 0,2 segundo para diálogos ao vivo, e um agente com a skill de passada de som para jogos pode criar um conjunto de sons e colocá-los em um projeto de jogo, como mostra o exemplo em Godot no blog do Mirli.",
        film: "Filme: É só pedir ao Claude",
        shots: "Capturas de tela: Agentes, Efeitos sonoros",
      },
      video: {
        title: "YouTubers e criadores de vídeo",
        body: "Locuções, vinhetas, música de fundo e efeitos sonoros para um vídeo, sem créditos que acabam e sem enviar nada. Narre com uma voz inicial como Atlas ou Otis, ou clone a sua própria voz uma vez e use em todos os vídeos. Cada modelo mostra o selo de licença, então você vê antes de publicar se ele permite uso comercial.",
        film: "Filme: Conheça o Mirli",
        shots: "Captura de tela: Estúdio",
      },
      audiobooks: {
        title: "Quem faz audiolivros e podcasts",
        body: "Transforme um manuscrito em um audiolivro pronto: um narrador e uma voz para cada personagem, pronúncias corrigidas uma única vez, música e som ambiente sob cada capítulo e uma verificação ACX antes de exportar em M4B ou MP3. Podcasts e audiodramas contam com o mesmo estúdio, além da exportação como feed de podcast.",
        film: "Filme: Do manuscrito ao audiolivro",
        shots: "Capturas de tela: Elenco do audiolivro, Verificação ACX, Listen",
      },
      musicians: {
        title: "Músicos e compositores",
        body: "Esboce uma canção a partir de uma letra, experimente em três gêneros, estenda a versão de que você gostar e separe em stems para retrabalhar no estúdio. Toque uma melodia em um teclado MIDI e deixe um modelo executá-la com cordas ou metais.",
        film: "Filme: Escreva uma canção",
        shots: "Captura de tela: Música",
      },
      developers: {
        title: "Desenvolvedores de IA local e de agentes",
        body: "{total} modelos abertos por trás de um só app e uma só API, todos rodando por um runtime nativo em C++, sem Python. Um servidor MCP com {tools} ferramentas, rotas de fala compatíveis com a OpenAI, Docker para uma máquina sem interface gráfica e um guia de instalação que um agente consegue seguir sozinho.",
        film: "Filme: É só pedir ao Claude",
        shots: "Capturas de tela: Modelos, Agentes",
      },
    },
  },
  facts: {
    title: "Ficha técnica",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "Preço", detail: "Gratuito. Sem assinatura, créditos nem conta." },
      licence: {
        term: "Licença",
        detail:
          "O Mirli é MIT. Os pesos de cada modelo têm a própria licença, mostrada antes do download, e é essa licença que decide o que você pode fazer com o resultado.",
      },
      makes: {
        term: "O que cria",
        detail:
          "Fala e vozes clonadas, canções com vocais, instrumentais, efeitos sonoros e loops de ambiência, conversão de voz, separação de stems, mixagens multipista e audiolivros.",
      },
      models: {
        term: "Modelos",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "{total} no catálogo. {verified} foram verificados de ponta a ponta e vêm ativados por padrão (Stable Audio 3.0 SFX, Stable Audio 3.0 Small Music, ACE-Step 1.5 Turbo, MiniMax Music 3); outros {optIn} podem ser ativados, 45 deles de texto para fala.",
      },
      voices: {
        term: "Vozes",
        detail:
          "8 vozes iniciais prontas no Voice Lab, mais de 50 vozes embutidas nos modelos e clonagem a partir de 1 a 5 clipes.",
      },
      runsOn: {
        term: "Roda em",
        detail:
          "No seu próprio computador, offline depois que um modelo é baixado. GPUs NVIDIA usam CUDA e o Apple silicon usa Metal. Sem uma GPU compatível, roda na CPU, onde um clipe leva minutos em vez de segundos.",
      },
      runtime: {
        term: "Runtime",
        /** `<link>` goes to the audio.cpp repository. */
        detail:
          "<link>audio.cpp</link>, um runtime nativo em C++. Não é preciso instalar Python nem o CUDA toolkit.",
      },
      install: {
        term: "Instalação",
        detail:
          "Windows 10 e 11 (x64), macOS (Apple silicon e Intel, assinado e notarizado), Linux x64 como AppImage ou .deb, e Docker para um servidor sem interface gráfica.",
      },
      agents: {
        term: "Para agentes",
        detail:
          "Um servidor MCP com {tools} ferramentas, três skills de agente (incluindo uma passada de som completa para jogos), uma API HTTP local e rotas de fala e transcrição compatíveis com a OpenAI.",
      },
      data: {
        term: "Dados",
        detail:
          "O áudio é salvo como arquivos WAV em ~/.mirli, com a biblioteca em um único arquivo SQLite ao lado deles. Nada é enviado para lugar nenhum.",
      },
      formerly: {
        term: "Nome anterior",
        detail: "Soundbox. O repositório no GitHub é github.com/mirli-ai/soundbox.",
      },
      founder: { term: "Fundador", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "Quanto tempo leva uma geração",
    body: "Medido em uma RTX 5080 (16 GB) com o audio.cpp 0.9.2. \"A quente\" significa que o modelo já estava carregado. Uma GPU menor é mais lenta, e só na CPU o mesmo clipe leva minutos.",
    request: "Pedido",
    model: "Modelo",
    time: "Tempo",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "Efeito sonoro de 5 s", time: "1,3 s a quente, 11,8 s a frio" },
      instrumental: { what: "Instrumental de 10 s", time: "8,0 s" },
      song: { what: "Canção com letra de 15 s", time: "15 s a quente, 151 s no primeiro carregamento" },
      orchestral: { what: "Peça orquestral de 15 s", time: "42 s" },
      speech: { what: "Primeiro áudio de uma fala em streaming", time: "cerca de 0,2 s" },
    },
  },
  stills: {
    title: "Capturas de tela e GIFs",
    body: "Tiradas do app em execução. Clique em uma para ver o arquivo em tamanho real.",
    gifs: "GIFs",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "A página inicial do Mirli no tema escuro: atalhos para o estúdio, a música e os efeitos sonoros acima dos sons mais recentes",
        caption: "A página inicial, com atalhos para o estúdio, a música e os efeitos sonoros.",
      },
      dashboardLight: {
        alt: "A página inicial do Mirli no tema claro: atalhos para o estúdio, a música e os efeitos sonoros acima dos sons mais recentes",
        caption: "A página inicial no tema claro.",
      },
      voiceLab: {
        alt: "O Voice Lab: vozes salvas em cartões e em uma tabela, clonadas de um clipe ou embutidas em um modelo, com o número de leituras de cada uma",
        caption: "O Voice Lab, onde ficam as vozes iniciais, as embutidas e as clonadas.",
      },
      voiceClone: {
        alt: "Clonar uma voz: uma área para enviar ou gravar até cinco clipes de uma mesma pessoa, um cronômetro do clipe e campos para o nome, o modelo e as notas da voz",
        caption: "Clone uma voz a partir de até cinco clipes de uma mesma pessoa.",
      },
      studio: {
        alt: "O Studio do Mirli: um roteiro distribuído entre três vozes acima de uma linha do tempo com narração, diálogo, uma base musical, ambiência e efeitos sonoros em cinco faixas",
        caption: "O Studio, com um roteiro distribuído entre três vozes acima da linha do tempo.",
      },
      music: {
        alt: "A página Music: um formulário com modelo, licença, chave de letra, estilos e andamento ao lado de sete faixas geradas, uma delas no player",
        caption: "A página de música aceita um prompt de estilo ou uma letra.",
      },
      sfx: {
        alt: "A página SFX: o editor de prompt ao lado de dez efeitos sonoros com seus selos de licença, modelos e durações",
        caption: "A página de efeitos sonoros. Cada versão guarda o prompt, o modelo e a seed.",
      },
      audiobookCast: {
        alt: "O editor de audiolivros: uma lista de capítulos, os parágrafos do capítulo marcados com quem lê cada um, a aba Cast com uma voz e um modelo para o narrador e para cada personagem, e a linha do tempo do capítulo",
        caption: "O editor de audiolivros, com uma voz para o narrador e para cada personagem.",
      },
      audiobookAcx: {
        alt: "A janela de exportação do audiolivro com a predefinição ACX: o RMS, o pico, o piso de ruído e o som ambiente de cada capítulo, marcados como aprovados ou reprovados",
        caption: "A verificação ACX antes de exportar um audiolivro.",
      },
      listenPlayer: {
        alt: "O player Listen em tela cheia: o texto do livro com o parágrafo que está sendo lido em destaque, acima dos controles de reprodução",
        caption: "Listen, com o texto acompanhando a leitura.",
      },
      agents: {
        alt: "A página Agents: contagem de chamadas do dia, comandos de conexão para copiar e colar e os clientes MCP que já se conectaram",
        caption: "A página de agentes lista cada cliente MCP que se conectou e o que ele chamou.",
      },
      models: {
        alt: "A página Models: os pacotes Fast, Balanced, Quality e Max, cada um indicando um modelo para efeitos sonoros, música e voz, com o tamanho",
        caption: "Os pacotes de modelos instalam um modelo para efeitos sonoros, um para música e um para voz.",
      },
      threeModels: {
        alt: "O mesmo prompt e a mesma seed gerados pelo Stable Audio 3.0 Small Music, pelo MiniMax Music 3 e pelo ACE-Step 1.5 Turbo, com tempos de geração medidos em uma RTX 5080",
        caption: "O mesmo prompt em três modelos de música, com os tempos de geração.",
      },
    },
  },
  brand: {
    title: "Marca, cores e tipografia",
    body: "A marca é um M desenhado com um único traço de caneta que começa como uma onda sonora, sobre um bloco arredondado. Use o bloco que combinar com o seu fundo e, por favor, não mude as cores nem redesenhe a marca.",
    png: "PNG, 1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Bloco Dusk", alt: "A marca do Mirli, bloco Dusk" },
      paper: { label: "Bloco Paper", alt: "A marca do Mirli, bloco Paper" },
    },
    colours: "Cores",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "O fundo do tema escuro: um cinza-escuro quente, nunca preto puro.",
      paper: "O fundo do tema claro e o texto no tema escuro.",
      ink: "Texto sobre o Paper, a marca e os botões.",
      chalk: "Rótulos e texto secundário no tema escuro.",
      beak: "Onde há som acontecendo: o cursor de reprodução, um modelo em execução. Um ponto ou uma linha fina, nunca texto.",
    },
    type: "Tipografia",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display>, uma fonte condensada de cartaz, só para a marca, o logotipo e os títulos de página; <inter>Inter</inter> para a interface e tudo o que se lê por mais tempo; e <courier>Courier Prime</courier> para rótulos e a linha de registro sob cada som. As três são gratuitas sob a SIL Open Font License.",
  },
  links: {
    title: "Links",
    items: {
      download: "Baixar o Mirli",
      source: "Código-fonte no GitHub",
      release: "A release mais recente no GitHub",
      docs: "Documentação",
      voices: "Vozes",
      music: "Amostras de música",
      sfx: "Amostras de efeitos sonoros",
      sfxLibrary: "A biblioteca de sons gratuita",
      studio: "O estúdio",
      audiobooks: "Audiolivros",
      models: "Modelos e licenças",
      mcp: "O servidor MCP",
    },
  },
  contact: {
    title: "Contato",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Anthony Saviano é o fundador do Mirli. Para entrevistas, dúvidas de review ou um arquivo em outro formato, envie um e-mail para <mail>{email}</mail>. Investidores e parceiros podem escrever para <invest>{investorEmail}</invest>.",
    /** While there is no press address yet. */
    issue:
      "Para entrevistas, dúvidas de review ou um arquivo em outro formato, <issue>abra uma issue no GitHub</issue>.",
  },
};

export default press;
