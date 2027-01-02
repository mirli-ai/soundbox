import type { consoleText } from "../../en/app/console";
import type { TranslationOf } from "../../messages";

const consoleDesk: TranslationOf<typeof consoleText> = {
  title: "Console",
  meter: "Progresso: {percent}%",
  tagline: "Console · Mk I · rack de texto para SFX",

  lamps: {
    power: "Ligado",
    ready: "Pronto",
    busy: "Ocupado",
    error: "Erro",
  },

  phases: {
    queued: "NA FILA",
    installing: "INSTALA",
    loading: "CARREGA",
    downloading: "BAIXA",
    generating: "GERA",
    encoding: "CODIFICA",
    done: "FEITO",
    busy: "OCUPADO",
    error: "ERRO",
    ready: "PRONTO",
    starting: "INICIA",
  },

  session: "sessão {id}",
  newSession: "nova sessão",
  switchToChat: "Mudar para a visão de conversa",
  chatHint: "Visão de conversa (mesma sessão)",

  model: {
    title: "Modelo",
    mono: "mono",
    stereo: "estéreo",
    scanning: "Procurando…",
    none: "Nenhum modelo informado",
    tooltip: "{name} · {status} · máx. {seconds} s · {licence}",
    statuses: {
      not_installed: "não instalado",
      needs_runtime: "falta o runtime",
      installed: "instalado",
      downloading: "baixando",
      loaded: "carregado",
      incomplete: "incompleto",
      error: "erro",
    },
    install: "instalar em Modelos →",
  },

  program: {
    title: "Programa",
    hint: "material · ação · espaço",
    enhance: "melhorar",
    enhancing: "melhorando…",
    undo: "desfazer",
    placeholder: "caixa de madeira pesada caindo em piso de concreto, microfone próximo, sala seca",
    prompt: "Prompt",
    reject: "Evitar",
    rejectHint: "Prompt negativo: o que evitar",
    rejectUnsupported: "Este modelo não aceita prompt negativo",
    negativePlaceholder: "reverb, música, vozes",
    notWired: "não conectado neste modelo",
    negativePrompt: "Prompt negativo",
  },

  transport: {
    title: "Transporte",
    gen: "Gerar",
    generate: "Gerar",
    queueAnother: "Pôr outra geração na fila",
    stop: "Parar",
    stopLabel: "Parar a tarefa em andamento",
    estimate: "Est.",
    takes: "Variações",
    out: "Saída",
    queuePosition: "nº {position} na fila",
  },

  parameters: {
    title: "Parâmetros",
    hint: "{model} · clique duas vezes em um controle para redefinir",
    length: "Duração",
    takes: "Variações",
    steps: "Passos",
    guidance: "Guidance",
    seed: "Seed",
    random: "ALEATÓRIA",
    roll: "Sortear uma nova seed",
    rollHint: "Sortear uma nova seed e travá-la",
    lock: "Travar",
    lockHint: "Travada: sempre a mesma seed. Destravada: uma seed nova a cada geração.",
  },

  controls: {
    drag: "Arraste",
    dragReset: "Arraste · clique duas vezes para redefinir",
    turn: "Arraste para cima/baixo · Shift para ajuste fino",
    turnReset: "Arraste para cima/baixo · Shift para ajuste fino · clique duas vezes para redefinir",
  },

  patches: {
    title: "Memória de patches",
    store: "Salvar",
    storeHint: "Arme e depois pressione um slot para sobrescrevê-lo com o painel atual",
    clear: "Limpar",
    clearHint: "Arme e depois pressione um slot para esvaziá-lo",
    pressToOverwrite: "Pressione para sobrescrever",
    pressToClear: "Pressione para esvaziar",
    pressToRecall: "Pressione para recuperar",
    emptyHint: "Vazio: pressione para salvar o painel atual",
    empty: "vazio",
    unnamed: "vazio",
    about:
      "Um slot guarda todos os controles, inclusive o prompt. Slot vazio: pressione para salvar. Slot ocupado: pressione para recuperar; arme “Salvar” ou “Limpar” antes para sobrescrevê-lo ou esvaziá-lo. Fica salvo só neste navegador.",
  },

  monitor: {
    title: "Monitor",
    sounds: { one: "{count} som", many: "{count} de sons", other: "{count} sons" },
    none: "vazio",
    empty: "O resultado aparece aqui. Tudo o que você gera também fica na Biblioteca.",
    lostContact: "Perdido o contato com a transmissão da tarefa: {error}",
    recall: "Recuperar no painel",
    recallLabel: "Recuperar estas configurações no painel",
    failed: "A tarefa falhou.",
    cancelled: "Cancelada",
  },

  summary: {
    seed: "seed {seed}",
    steps: "{steps} passos",
    without: "sem “{prompt}”",
  },

  instruments: {
    drums: "Bateria",
    vocals: "Voz",
    bass: "Baixo",
    guitar: "Guitarra",
    keys: "Teclas",
    other: "Outros",
  },
};

export default consoleDesk;
