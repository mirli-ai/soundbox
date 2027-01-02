import type { modelsText } from "../../en/app/models";
import type { TranslationOf } from "../../messages";

const models: TranslationOf<typeof modelsText> = {
  kinds: {
    sfx: "SFX",
    music: "Música",
    speech: "Fala",
    "voice-change": "Troca de voz",
    separation: "Separação",
  },
  kindOther: "Outros",
  remote: "Remoto",
  notInList: "Fora da sua lista",

  status: {
    not_installed: "Não instalado",
    needs_runtime: "Falta o runtime",
    installed: "Instalado",
    downloading: "Baixando",
    loaded: "Carregado",
    incomplete: "Incompleto",
    error: "Erro",
  },
  statusOutdated: "Precisa atualizar",
  browserStatus: {
    notInstalled: "Disponível",
    installed: "Em cache",
    downloading: "Carregando",
  },

  page: {
    title: "Modelos",
    introLocal:
      "Os modelos de pesos abertos que criam seus sons. Um fica na VRAM por vez; carregar outro descarrega o atual.",
    introRemote: "Modelos que rodam em outro lugar: cada geração é enviada a eles, então não há nada para baixar.",
    loadFailed: "Não foi possível carregar os modelos",
    emptyLocal: "O backend não informou nenhum modelo.",
    emptyEndpoints:
      "Nenhum modelo ainda. Adicione um servidor seu ou uma API hospedada em <settings>Configurações → Endpoints</settings>.",
    empty: "Nenhum modelo disponível aqui ainda.",
    searchLabel: "Buscar modelos",
    searchPlaceholder: "Buscar nomes, autores e descrições",
    kindLabel: "Tipo",
    allKinds: "Todos",
    installedFilter: "Instalados · {count}",
    commercialFilter: "Uso comercial",
    commercialFilterTitle: "Só modelos cuja licença permite uso comercial sem condições.",
    fitsFilter: "Cabe na minha GPU",
    fitsFilterTitle: "VRAM estimada de no máximo {size}, a capacidade desta GPU.",
    clear: "Limpar",
    clearLabel: "Limpar todos os filtros",
    noMatches: "Nenhum modelo encontrado.",
    rowLabel: "{model}, de {vendor}, {status}. Mostrar detalhes",
    rowLabelNotInList: "{model}, de {vendor}, fora da sua lista. Mostrar detalhes",
    lastDownloadFailed: "O último download falhou: {reason}",
  },

  actions: {
    resume: "Continuar",
    resumeNamed: "Continuar o carregamento de {model}",
    repair: "Reparar",
    repairNamed: "Reparar {model}: baixar o que falta",
    load: "Carregar",
    loadNamed: "Carregar {model}",
    firstUseTitle: "O primeiro uso transfere {size} para este navegador",
    download: "Baixar",
    downloadNamed: "Baixar {model}",
    unload: "Descarregar",
    unloadNamed: "Descarregar {model}",
    add: "Adicionar",
    addNamed: "Adicionar {model} aos seus modelos",
    deleteNamed: "Excluir {model}",
  },

  downloadingWeights: "Baixando os pesos",

  browserLoad: {
    load: "Carregar modelo",
    loading: "Carregando: {percent}%",
    resume: "Continuar o carregamento",
    retry: "Tentar de novo",
  },

  picker: {
    model: "Modelo",
    choose: "Escolha um modelo",
    loaded: "Carregado",
    cached: "Em cache",
    loading: "Carregando",
    partial: "Parcial",
    retry: "Tentar de novo",
    firstUse: "Primeiro uso",
    browseAll: "Ver todos os modelos para desktop",
  },

  packs: {
    title: "Pacotes",
    intro:
      "Um modelo para efeitos sonoros, um para música e um para voz, escolhidos para esta máquina. Só licenças que permitem uso comercial; o resto está na lista abaixo.",
    hide: "Ocultar pacotes",
    show: "Mostrar pacotes",
    tiers: {
      fast: {
        name: "Rápido",
        blurb: "O modelo mais leve de cada tipo: gera depressa e roda em GPUs pequenas e na CPU.",
      },
      balanced: { name: "Equilibrado", blurb: "O que a configuração inicial escolheria para esta máquina." },
      quality: { name: "Qualidade", blurb: "O modelo mais pesado de cada tipo que ainda cabe na sua GPU." },
      max: {
        name: "Máximo",
        blurb: "O modelo mais pesado de cada tipo, cabendo ou não. Para uma placa maior, ou para quem tem paciência.",
      },
    },
    intents: { sfx: "Efeitos sonoros", music: "Música", voice: "Voz" },
    allHere: "Tudo deste pacote já está nesta máquina.",
    overBudget: "Parte disso não cabe na sua GPU.",
    installed: "Instalado",
    install: { one: "Instalar {count} modelo", many: "Instalar {count} de modelos", other: "Instalar {count} modelos" },
  },

  assistant: {
    title: "Assistente de prompt",
    intro:
      "Um pequeno modelo local que reescreve prompts curtos de um jeito que os modelos de som entendem melhor. Vem desativado: ative-o e escolha um modo em Configurações.",
    engine: "Motor",
    engineMissing: "Roda o modelo. Instale isto primeiro.",
    install: "Instalar",
    recommended: "Recomendado",
    active: "Ativo",
    use: "Usar",
  },

  detail: {
    label: "Detalhes de {model}",
    close: "Fechar detalhes",
    unverified: "Não verificado",
    unverifiedTitle:
      "Ninguém gerou um som com este modelo pelo Mirli ainda: os padrões e até a licença podem não estar confirmados.",
    catalogNote:
      "Um modelo extra que roda pelo runtime audio.cpp. Adicione-o à sua lista e depois baixe-o como os demais.",
    selfTest: "Autoteste",
    testing: "Testando…",
    selfTestPassed:
      "Gerou {rendered} s de áudio em {elapsed} s em {device}, incluindo o carregamento, se houve. Nada foi salvo.",
    selfTestFailed: "O autoteste falhou em {device}: {error}",
    selfTestFailedUnknown: "O autoteste falhou em {device}: erro desconhecido",
    unknownDevice: "desconhecido",
    selfTestNotStarted: "Não foi possível iniciar o autoteste.",
    downloadFailed: "O download falhou.",
    downloadingModel: "Baixando {model}",
    downloadingModelAt: "Baixando {model}, {date}",
    incomplete:
      "O download não terminou, então estes pesos não podem ser usados. “Reparar” baixa o que falta; o que já está no disco é mantido.",
    gated:
      "Este é um repositório com acesso restrito. O download exige os <em>dois</em> passos: só o token não basta, e sem um deles o download falha com erro 403.",
    gatedAccept: "Aceite a licença em <repo>{repo}</repo> com a mesma conta do Hugging Face.",
    gatedToken: "Adicione um token de acesso de leitura em <settings>Configurações</settings>.",
    gatedTokenDone: "Token de acesso adicionado em <settings>Configurações</settings>: feito.",
    needsNewerRuntime: "Precisa do audio.cpp {version} ou mais recente.",
    needsNewerRuntimeUnknown: "Precisa de uma versão mais recente do audio.cpp.",
    needsRuntime:
      "Os pesos foram baixados, mas o runtime audio.cpp, que roda {model}, ainda não está instalado. É um download único, compartilhado por todos os modelos.",
    needsVirtualenv: "{model} precisa de um virtualenv próprio, então o Mirli não consegue instalá-lo automaticamente.",
    setupGuide: "Veja <guide>o guia de instalação</guide>.",
    licence: "Licença",
    specs: "Especificações",
    settings: "Configurações que aceita",
    files: "Arquivos",
    vramEstimate: "VRAM estimada",
    maxDuration: "Duração máxima",
    sampleRate: "Taxa de amostragem",
    channels: "Canais",
    stereo: "Estéreo",
    mono: "Mono",
    endpointNote: "Edite ou remova este endpoint em Configurações → Endpoints.",
    deleteWeights: "Excluir pesos",
    removeFromList: "Remover da lista",
    nonCommercialTitle: "Este modelo proíbe uso comercial",
    nonCommercialBody:
      "{model} é distribuído sob a licença <license>{license}</license>, que não permite uso comercial. O áudio que você gerar com ele não pode ser incluído em um produto, em um projeto de cliente nem em nada que gere receita.",
    nonCommercialConfirm: "Entendi, baixar mesmo assim",
    deleteTitle: "Excluir os pesos em cache?",
    deleteBody: "Os pesos de {model} serão removidos do disco. Você pode baixá-los de novo depois.",
  },

  runtime: {
    label: "Runtime audio.cpp",
    updateLabel: "Atualização do runtime audio.cpp",
    installing: "Instalando o runtime audio.cpp",
    updating: "Atualizando o runtime audio.cpp",
    install: "Instalar runtime",
    update: "Atualizar runtime",
    installFailed: "A instalação falhou.",
    downloadsOff: "Este servidor não permite downloads, então quem o administra precisa instalar o audio.cpp.",
    badOverride:
      "<env>MIRLI_AUDIOCPP_BIN</env> aponta para <path>{path}</path>, mas não há arquivo lá, então nenhum modelo pode rodar. Corrija o caminho, ou remova a variável e reinicie o Mirli para que ele instale a própria cópia.",
    missing: "O runtime audio.cpp ainda não está instalado",
    missingBody:
      "Todos os modelos daqui rodam nele. Baixar um modelo o instala antes, ou instale-o agora: é um download único, compartilhado por todos os modelos.",
    available: "audio.cpp {version} disponível",
    modelsNeedNewer: "Alguns modelos precisam de um audio.cpp mais recente",
    installedVersion: "Instalado: {version}",
    neededBy: "Necessário para {models}",
    neededByMore: "Necessário para {models} e mais {count}",
  },

  notReady: {
    notInstalled: "{model} ainda não está instalado. Baixe-o em Modelos antes de gerar.",
    runtimeOutdated: "{model} precisa do audio.cpp {version} ou mais recente. Atualize o runtime em Modelos.",
    runtimeOutdatedUnknown: "{model} precisa de uma versão mais recente do audio.cpp. Atualize o runtime em Modelos.",
    needsPackages: "{model} precisa de {packages} para rodar. Veja o comando de instalação em Modelos.",
    runtimeMissing: "Falta o runtime de {model}. Veja o comando de instalação em Modelos.",
    downloading: "{model} ainda está baixando os pesos. Você poderá gerar quando isso terminar.",
    incomplete:
      "O download de {model} não terminou, então os pesos não podem ser usados. Repare-o em Modelos; o que já está lá é mantido.",
    error: "{model} está com erro e não pode gerar agora.",
    unknown: "{model} não está pronto para gerar.",
  },

  blocker: {
    loadingModels: "Carregando a lista de modelos.",
    noModel: "Nenhum modelo escolhido ainda.",
    noModelLink: "Escolha um em Modelos",
    browserNotLoaded: "Carregue este modelo para começar a criar.",
    notInstalled: "{model} não está instalado: é preciso baixar os pesos antes de usá-lo.",
    notInstalledLink: "Baixe-o em Modelos",
    runtimeOutdated: "{model} precisa do audio.cpp {version} ou mais recente.",
    runtimeOutdatedUnknown: "{model} precisa de uma versão mais recente do audio.cpp.",
    runtimeOutdatedLink: "Atualize o runtime em Modelos",
    needsPackages: "{model} foi baixado, mas este servidor não tem um runtime para ele (precisa de {packages}).",
    runtimeMissing: "{model} foi baixado, mas este servidor não tem um runtime para ele.",
    runtimeMissingLink: "Veja o comando de instalação em Modelos",
    browserLoading: "O modelo está sendo carregado no seu navegador.",
    downloading: "{model} ainda está sendo baixado. “Gerar” é liberado quando terminar.",
    downloadingLink: "Acompanhe em Modelos",
    browserPartial: "Carregado em parte. Abra o seletor de modelos para continuar.",
    incomplete:
      "O download de {model} não terminou, então os pesos ainda não podem ser usados. O que já está lá é mantido.",
    incompleteLink: "Repare-o em Modelos",
    browserError: "Não foi possível carregar este modelo. Abra o seletor de modelos para tentar de novo ou escolher outro.",
    error: "{model} está com erro e não pode gerar agora.",
    openModels: "Abrir Modelos",
    cannotEdit: {
      extend: "{model} não consegue estender um som. Escolha um modelo que consiga.",
      cover: "{model} não consegue fazer cover de um som. Escolha um modelo que consiga.",
      repaint: "{model} não consegue repintar um som. Escolha um modelo que consiga.",
    },
    cannotEditLink: "Comparar modelos",
    extendTooShort: "Para estender, a duração precisa ser maior que os {seconds} s do original.",
    loopTooShort: "Um loop precisa de pelo menos {seconds} s.",
    emptySpeech: "Digite o que a voz deve dizer.",
    emptySound: "Descreva o som a criar.",
  },
};

export default models;
