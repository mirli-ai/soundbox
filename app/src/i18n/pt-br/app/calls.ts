import type { callsText } from "../../en/app/calls";
import type { TranslationOf } from "../../messages";

const calls: TranslationOf<typeof callsText> = {
  backToCalls: "Voltar às ligações",
  newCharacter: "Novo personagem",
  callName: "Ligar para {name}",
  number: "Nº {number}",

  home: {
    eyebrow: "ligações",
    title: "Ligações",
    intro:
      "Ligações de voz em tempo real com personagens, na sua própria GPU. Você fala, eles respondem em voz alta com a própria voz, e você pode interromper quando quiser.",
    unreachable: "Não foi possível acessar o servidor do Mirli: {error}",
    voiceTag: "voz",
    characterTag: "personagem",
    talkToMirli: "Falar com o Mirli",
    talkToMirliHint: "Uma ligação de voz com o próprio Mirli, com legendas ao vivo.",
    newCharacterHint:
      "Escreva quem é o personagem e escolha uma voz. O retrato é opcional: envie um ou peça ao Mirli para desenhar.",
    characters: "Personagens",
    loading: "Carregando…",
    charactersFailed: "Não foi possível carregar os personagens: {error}",
    voiceCall: "Ligação de voz para {name}",
    edit: "Editar {name}",
    recent: "Ligações recentes",
    free: "As ligações nesta máquina são gratuitas e ilimitadas.",
    freeAndTalked:
      "As ligações nesta máquina são gratuitas e ilimitadas. Tempo de conversa desde que o Mirli foi iniciado: {time}.",
    when: "quando",
    with: "com",
    length: "duração",
    worker: {
      loading: "serviço de voz …",
      unknown: "serviço de voz: estado desconhecido",
      running: "serviço de voz em execução",
      ready: "serviço de voz pronto",
      down: "serviço de voz parado",
    },
  },

  setup: {
    unsupported: "As ligações precisam do Windows e de uma GPU NVIDIA.",
    notRunning:
      "O serviço de voz está parado. Ele precisa do Windows, de uma GPU NVIDIA e de uma <guide>configuração à parte</guide>.",
    begin: "Configurar ligações",
    running: "Configurando as ligações",
    progress: "Configuração das ligações",
    size: "Download de {size}",
    sizeUnknown: "Download",
  },

  voicePicker: {
    label: "Voz",
    default: "Voz padrão",
    saved: "Voz salva",
  },

  editor: {
    characterTag: "personagem",
    newCharacterTag: "novo personagem",
    loadFailed: "Não foi possível carregar este personagem: {error}",
    nameMissing: "Dê um nome ao personagem.",
    promptMissing: "Descreva o retrato a desenhar.",
    confirmDelete: "Excluir {name}? A persona e o retrato também serão excluídos.",
    drawnOnSave: "Desenhado ao salvar",
    portrait: "Retrato",
    portraitOptional: "Retrato <optional>(opcional)</optional>",
    sources: {
      keep: "Manter",
      none: "Nenhum",
      upload: "Enviar",
      draw: "Desenhar",
    },
    pickAnother: "Escolher outro",
    replacePortrait: "Substituir retrato",
    uploadPortrait: "Enviar um retrato",
    clearUpload: "Remover o arquivo enviado",
    portraitPrompt: "Descrição do retrato",
    portraitPromptPlaceholder:
      "Foto de uma mulher simpática de uns quarenta anos, cabelo grisalho cacheado, avental verde, de frente para a câmera, luz quente",
    portraitHint: "Aparece no cartão e durante a ligação. Sem retrato, o cartão mostra a inicial do nome.",
    name: "Nome",
    namePlaceholder: "Rosa",
    persona: "Persona",
    personaPlaceholder: "Deixe em branco para um padrão simpático",
    personaHint:
      "Quem é, como fala, o que pergunta. Tudo o que o personagem diz é lido em voz alta, então peça frases simples e faladas: sem listas, sem emoji, nada entre colchetes.",
    voice: "Voz",
    voiceHint:
      "As ligações usam suas vozes salvas. Se você não escolher nenhuma, é usada uma voz salva com o nome do personagem, se existir.",
    drawAndSave: "Desenhar e salvar",
    drawAndCreate: "Desenhar e criar",
    create: "Criar personagem",
    saved: "Salvo.",
  },

  makeVoice: {
    open: "Criar uma voz para ligações a partir de uma voz pronta",
    title: "Criar uma voz para ligações",
    intro:
      "Uma voz pronta lê o seu roteiro, e esse clipe vira a voz das ligações. Ele copia também a interpretação, então escreva do jeito que {name} falaria.",
    introNoName:
      "Uma voz pronta lê o seu roteiro, e esse clipe vira a voz das ligações. Ele copia também a interpretação, então escreva do jeito que o personagem falaria.",
    empty: "Nenhuma voz pronta ainda. Salve uma em “Vozes” (“Nova voz” e depois “Integrada”) e volte aqui.",
    preset: "Voz pronta",
    script: "Roteiro",
    length:
      "Cerca de {seconds} s. As ligações usam os primeiros {max} s, então mire entre 8 e {max}: uma ou duas frases no jeito de falar do personagem, com uma pergunta.",
    saveAs: "Salvar como",
    voiceName: "Voz de {name}",
    voiceNameDefault: "Voz para ligações",
    noSound: "A leitura terminou sem gerar som.",
    notFinished: "A leitura não terminou.",
    readAgain: "Ler de novo",
    use: "Usar esta voz",
    reading: "Lendo: {percent}%",
    read: "Ler",
  },

  call: {
    header: "ligação nº {number} · {name}",
    states: {
      off: "pronto para ligar",
      starting: "conectando",
      idle: "sua vez",
      listening: "ouvindo",
      thinking: "pensando",
      speaking: "falando",
      error: "erro",
      closed: "ligação encerrada",
    },
    saySomething: "Diga alguma coisa.",
    onNow: "Agora você está falando com {name}.",
    switchFailed: "Não foi possível trocar: {error}",
    switchTitle: "colocar outro personagem na ligação",
    callSomeone: "Ligue para {name}.",
    justTalk: "É só falar.",
    aboutSomeone:
      "Uma ligação de voz com {name}: legendas ao vivo, e você pode interromper quando quiser.",
    aboutMirli: "Uma ligação de voz com o Mirli: legendas ao vivo, e você pode interromper quando quiser.",
    connecting: "Conectando…",
    start: "Iniciar ligação de voz",
    mute: "Silenciar",
    muted: "Silenciado",
    type: "Digitar",
    switch: "Trocar",
    smallerText: "Texto menor",
    biggerText: "Texto maior",
    end: "Desligar",
    message: "Mensagem",
    messagePlaceholder: "Digite em vez de falar",
    send: "Enviar",
  },

  ended: {
    label: "Ligação encerrada",
    title: "Ligação encerrada.",
    summary: "ligação com {name} · {time}",
    replies: { one: "{count} resposta", many: "{count} de respostas", other: "{count} respostas" },
    reasons: {
      dropped: "A conexão caiu.",
      lapsed: "A ligação expirou.",
      ended: "A ligação foi encerrada pelo servidor.",
      replaced: "Esta ligação continuou em outra aba.",
      error: "A ligação parou por causa de um erro.",
    },
    again: "Ligar de novo para {name}",
    back: "Voltar ao início",
  },

  problems: {
    serverUnreachable: "Não foi possível acessar o servidor do Mirli.",
    workerUnreachable: "Não foi possível acessar o serviço de voz ao vivo.",
    workerRefused: "O serviço de voz ao vivo recusou a ligação.",
    notTold: {
      one: "A ligação terminou aqui, mas não foi possível avisar o Mirli ({error}). A linha se libera sozinha em cerca de {count} segundo.",
      many:
        "A ligação terminou aqui, mas não foi possível avisar o Mirli ({error}). A linha se libera sozinha em cerca de {count} de segundos.",
      other:
        "A ligação terminou aqui, mas não foi possível avisar o Mirli ({error}). A linha se libera sozinha em cerca de {count} segundos.",
    },
    newVoice: "Voz: {name}. A primeira resposta com uma voz nova pode levar alguns segundos.",
    micRefusedTyped:
      "O acesso ao microfone foi negado, então esta ligação é por texto. Permita o microfone e ligue de novo para falar.",
    noMic: "Nenhum microfone encontrado, então esta ligação é por texto.",
    micRefused: "O acesso ao microfone foi negado. Permita-o para esta página e tente de novo.",
  },
};

export default calls;
