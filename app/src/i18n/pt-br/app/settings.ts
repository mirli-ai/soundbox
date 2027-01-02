import type { settingsText } from "../../en/app/settings";
import type { TranslationOf } from "../../messages";

const settings: TranslationOf<typeof settingsText> = {
  groups: {
    sound: {
      title: "Som e arquivos",
      description: "Como você ouve o áudio aqui e como é cada arquivo gerado.",
    },
    performance: {
      title: "Desempenho",
      description: "Onde a geração roda e por quanto tempo ela ocupa a memória.",
    },
    models: {
      title: "Modelos e motores",
      description: "De onde vêm os modelos: audio.cpp, seus próprios servidores, Hugging Face.",
    },
    helpers: {
      title: "Assistente de prompt e imagens",
      description: "Modelos auxiliares opcionais. Os dois vêm desativados.",
    },
    home: {
      title: "Home Assistant",
      description: "Voz para o Home Assistant e outros clientes Wyoming. Desativado por padrão.",
    },
    setup: {
      title: "Instalação",
      description: "Onde os sons são criados: com modelos neste computador ou só com modelos que rodam em outro lugar.",
    },
    storage: {
      title: "Armazenamento",
      description: "Onde os sons, os pesos e o índice ficam no disco.",
    },
    interface: {
      title: "Interface",
      description: "Fica salvo neste navegador, não no servidor.",
    },
    privacy: {
      title: "Atualizações e telemetria",
      description: "Tudo o que pode sair desta máquina e como impedir.",
    },
    danger: {
      title: "Redefinir",
      description: "Ações sem volta. Cada uma pergunta antes de fazer qualquer coisa.",
    },
  },

  settings: {
    "setup-simple": {
      label: "Instalação simples",
      description:
        "Só modelos que rodam em outro lugar: um servidor seu ou uma API hospedada. Nada para baixar, e as configurações para rodar modelos aqui ficam ocultas.",
    },
    "setup-include-local": {
      label: "Usar também modelos deste computador",
      description: "Na instalação simples, oferecer também os modelos já instalados aqui.",
    },
    "output-device": {
      label: "Dispositivo de reprodução",
      description: "Onde o Mirli toca o áudio. Só afeta as prévias; os arquivos gerados não mudam.",
    },
    "output-format": {
      label: "Formato de arquivo",
      description: "WAV mantém a qualidade total. MP3, OGG e Opus precisam do ffmpeg.",
    },
    normalize: {
      label: "Normalizar loudness",
      description: "Deixa todos os sons com um loudness integrado consistente, em LUFS.",
    },
    "trim-silence": {
      label: "Cortar silêncio",
      description: "Remove o silêncio do início e do fim do áudio gerado.",
    },
    "read-numbers": {
      label: "Números na fala",
      description:
        "Diz números, datas, valores e unidades como palavras em inglês. “Automático” pula os modelos que já fazem isso sozinhos.",
    },
    pronunciation: {
      label: "Pronúncia",
      description: "Como nomes e palavras são ditos, exceto nas ligações. As regras do próprio livro vêm primeiro.",
    },
    device: {
      label: "Dispositivo de processamento",
      description: "Onde a geração roda. “Automático” escolhe o mais rápido disponível.",
    },
    "auto-unload": {
      label: "Descarregar modelo automaticamente",
      description: "Libera a VRAM após este número de minutos sem uso. 0 mantém o modelo carregado.",
    },
    "audiocpp-mode": {
      label: "Motor de áudio",
      description: "“Local” usa o runtime que o Mirli gerencia; “Externo” usa o seu próprio audio.cpp.",
    },
    "models-dir": {
      label: "Pasta de modelos",
      description:
        "Onde ficam os pesos dos modelos. Pode ser alterada no modo “Externo”, para compartilhar um só conjunto de pesos.",
    },
    wyoming: {
      label: "Servidor Wyoming",
      description: "Texto para fala e fala para texto. Sem senha: qualquer coisa que alcance a porta pode usar o servidor.",
    },
    "wyoming-lan": {
      label: "Permitir outros dispositivos",
      description: "Qualquer dispositivo da sua rede, sem senha. Desativado: só este computador.",
    },
    "wyoming-port": {
      label: "Porta",
      description: "De 1024 a 65535.",
    },
    endpoints: {
      label: "Endpoints personalizados",
      description:
        "Envie a geração para um servidor seu ou para um provedor com a sua própria chave. Cada um aparece nos seletores de modelo.",
    },
    "hf-token": {
      label: "Token do Hugging Face",
      description: "Necessário para repositórios com acesso restrito. Só gravação: nunca é mostrado de novo depois de salvo.",
    },
    "hf-endpoint": {
      label: "Espelho de download",
      description: "Para redes que bloqueiam huggingface.co. Em branco, usa o Hugging Face.",
    },
    "llm-mode": {
      label: "Assistente de prompt",
      description: "Um modelo pequeno que transforma prompts curtos em prompts descritivos.",
    },
    artwork: {
      label: "Imagens",
      description: "Capas para músicas e avatares para vozes, desenhados por um pequeno modelo de imagem local.",
    },
    "data-dir": {
      label: "Diretório de dados",
      description: "A pasta do perfil aberto. Defina a raiz da instalação com MIRLI_DATA_DIR.",
    },
    "sounds-dir": {
      label: "Pasta de sons",
      description:
        "Onde o áudio gerado é gravado. Os sons existentes são movidos junto, então não mude isto durante uma geração.",
    },
    "weights-dir": {
      label: "Pesos dos modelos",
      description:
        "Compartilhados por todos os perfis, e o que mais ocupa espaço aqui. Altere em “Pasta de modelos”.",
    },
    language: {
      label: "Idioma",
      description: "Segue o do sistema até você escolher um.",
    },
    "sidebar-keep": {
      label: "Manter a barra lateral aberta no estúdio",
      description:
        "Desativado: nas páginas do estúdio, de Música e do Voice Lab, a navegação se recolhe a uma faixa de ícones para dar largura à linha do tempo.",
    },
    background: {
      label: "Fundo",
      description:
        "O que se move atrás dos painéis. “Fumaça” entra por um canto e o cursor a dispersa; “Líquido” é uma cor quente que você pode mexer; “Gradiente” é um tom suave da cor de destaque vindo dos cantos; “Pixel” é uma grade de luzes suaves que mostra o espectro do que está tocando. “Nenhum” mantém o fundo liso.",
    },
    "background-reactive": {
      label: "Fundo reativo",
      description: "O cursor empurra o fundo e o que estiver tocando o movimenta. Desativado, ele só flutua sozinho.",
    },
    "update-check": {
      label: "Verificar atualizações",
      description: "Pergunta uma vez por dia se saiu uma versão mais recente.",
    },
    "otel-endpoint": {
      label: "Telemetria MCP",
      description:
        "Exporta as chamadas de ferramentas dos agentes como traces e métricas do OpenTelemetry para o seu próprio coletor.",
    },
    "clear-hf-token": {
      label: "Apagar o token do Hugging Face",
      description:
        "Remove o token salvo. Os downloads com acesso restrito param de funcionar até você adicionar outro.",
    },
    "rerun-setup": {
      label: "Repetir a configuração inicial",
      description:
        "Passa de novo pela escolha de modelos. Ela só abre sozinha quando não há nenhum modelo instalado.",
    },
  },

  page: {
    title: "Configurações",
    subtitle: "Salvas localmente, junto com seus sons. As mudanças são salvas na hora.",
    loadFailed: "Não foi possível carregar as configurações",
    saveFailed: "Não foi possível salvar as configurações",
    groupsNav: "Grupos de configurações",
    search: "Buscar configurações",
    jumpToGroup: "Ir para o grupo",
    found: { one: "{count} configuração em {groups}", many: "{count} de configurações em {groups}", other: "{count} configurações em {groups}" },
    groupCount: { one: "{count} grupo", many: "{count} de grupos", other: "{count} grupos" },
    noMatch: "Nenhuma configuração corresponde a “{query}”",
    noMatchHint: "Tente uma palavra mais curta, como “gpu”, “pasta” ou “token”.",
    saved: "Salvo",
    changed: "Alterado",
    changedTitle: "Diferente do padrão",
    resetSetting: "Restaurar o padrão de {setting}",
    reset: "Restaurar padrão",
  },

  modes: {
    off: "Desativado",
    local: "Local",
    external: "Externo",
  },

  form: {
    baseUrl: "URL base",
    apiKeyOptional: "Chave de API (opcional)",
    replaceKey: "Substituir a chave salva",
    keyNotNeeded: "A maioria dos servidores locais não precisa",
    detected: "<name>{name}</name> já está rodando em <url>{url}</url>.",
    useIt: "Usar",
  },

  home: {
    address: "Endereço",
  },

  sound: {
    targetLoudness: "Loudness alvo em LUFS",
    numbersAuto: "Automático",
    numbersOn: "Ativado",
    numbersOff: "Desativado",
  },

  output: {
    description: "Onde o Mirli toca o áudio. Isto só afeta as prévias; os arquivos gerados não mudam.",
    unsupported:
      "Este navegador não permite escolher um dispositivo de saída, então a reprodução segue o padrão do sistema. O Chrome e o Edge permitem.",
    output: "Saída",
    systemDefault: "Padrão do sistema",
    unnamed: "Saída sem nome",
    refresh: "Atualizar a lista de dispositivos",
    labelsHidden:
      "Seu navegador oculta os nomes dos dispositivos até você conceder uma permissão de mídia uma vez. <show>Mostrar os nomes dos dispositivos</show>. Nada é gravado; o microfone é liberado na hora.",
    permissionDenied: "Permissão negada: os nomes dos dispositivos continuam ocultos",
    playTest: "Tocar som de teste",
    playing: "Tocando…",
    testHint: "Um tom de 1 segundo. Confirma que o som realmente sai deste dispositivo.",
    testPlayed: "Som de teste tocado",
    testPlayedDetail: "Esta saída funciona. Se você não ouviu nada, confira o volume.",
    testSilent: "Esta saída não está produzindo som",
    testSilentDetail:
      "A reprodução começou, mas não avançou: o dispositivo aceitou o áudio e parou. Em geral é um fone desligado ou desconectado. Escolha outra saída.",
    testFailed: "Não foi possível tocar o som de teste",
  },

  performance: {
    auto: "Automático",
    gpuFound: "GPU detectada: {name}",
    noGpu: "Nenhuma GPU detectada, usando a CPU.",
    runningOn: "Rodando em <device>{device}</device>.",
    runningOnFallback:
      "Rodando em <device>{device}</device>: {requested} foi solicitado, mas não está disponível, então a CPU está sendo usada.",
    minutes: "min",
  },

  models: {
    using: {
      managed: {
        plain: "Usando <b>o runtime gerenciado {version}</b>.",
        backend: "Usando <b>o runtime gerenciado {version}</b> no backend {backend}.",
      },
      env: {
        plain: "Usando <b>o seu próprio binário (MIRLI_AUDIOCPP_BIN)</b>.",
        backend: "Usando <b>o seu próprio binário (MIRLI_AUDIOCPP_BIN)</b> no backend {backend}.",
        version: "Usando <b>o seu próprio binário (MIRLI_AUDIOCPP_BIN), versão {version}</b>.",
        versionBackend:
          "Usando <b>o seu próprio binário (MIRLI_AUDIOCPP_BIN), versão {version}</b> no backend {backend}.",
      },
      path: {
        plain: "Usando <b>um audiocpp_cli encontrado no seu PATH</b>.",
        backend: "Usando <b>um audiocpp_cli encontrado no seu PATH</b> no backend {backend}.",
        version: "Usando <b>um audiocpp_cli encontrado no seu PATH, versão {version}</b>.",
        versionBackend:
          "Usando <b>um audiocpp_cli encontrado no seu PATH, versão {version}</b> no backend {backend}.",
      },
    },
    overrideMissing:
      "Nenhum runtime audio.cpp encontrado: MIRLI_AUDIOCPP_BIN aponta para <path>{path}</path>, mas não há arquivo lá. Corrija o caminho, ou remova a variável para que o Mirli instale a própria cópia.",
    noRuntime:
      "Nenhum runtime audio.cpp encontrado. O primeiro download de um modelo o instala, ou instale-o agora.",
    versionAvailable: "{version} disponível",
    folderExternal:
      "Aponte isto para a pasta de modelos do seu audio.cpp, e os dois apps verão os mesmos downloads. Em branco, volta ao padrão.",
    folderManaged:
      "Gerenciada pelo Mirli. Mude o motor de áudio para “Externo” para compartilhar uma pasta com um audio.cpp que você já usa.",
    tokenSaved: "Há um token salvo.",
    noToken: "Nenhum token salvo.",
    replaceToken: "Substituir o token salvo",
    saveToken: "Salvar token",
  },

  assistant: {
    modesHint:
      "“Local” roda um modelo pequeno que o Mirli gerencia; “Externo” aponta para o seu próprio servidor compatível com OpenAI (Ollama, LM Studio, …).",
    detectedModels: {
      one: "<name>{name}</name> já está rodando em <url>{url}</url> com {count} modelo carregado.",
      many: "<name>{name}</name> já está rodando em <url>{url}</url> com {count} de modelos carregados.",
      other: "<name>{name}</name> já está rodando em <url>{url}</url> com {count} modelos carregados.",
    },
    using: "Usando {model}.",
    install: "Instale o motor e um modelo na <link>página Modelos</link>.",
    modelName: "Nome do modelo",
    apiKeySaved: "Chave de API (opcional) · <note>há uma chave salva</note>",
    apiKeyNone: "Chave de API (opcional) · <note>nenhuma chave salva</note>",
  },

  artwork: {
    description:
      "Capas para a música que você gera e avatares para as vozes salvas, desenhados localmente por um pequeno modelo de imagem. Vem desativado: nada é baixado até você ativar. Os ícones de instrumento dos stems são desenhados pelo próprio app e não precisam disto.",
    mode: "Modo",
    modeHint:
      "“Local” roda um modelo de imagem que o Mirli instala; “Externo” aponta para um servidor que você já usa (Automatic1111, a API do ComfyUI, qualquer um compatível com OpenAI).",
    detectedCheckpoints: {
      one: "<name>{name}</name> já está rodando em <url>{url}</url> com {count} checkpoint.",
      many: "<name>{name}</name> já está rodando em <url>{url}</url> com {count} de checkpoints.",
      other: "<name>{name}</name> já está rodando em <url>{url}</url> com {count} checkpoints.",
    },
    engine: "Motor",
    engineOwnBuild: "sd-server (sua própria compilação)",
    engineAbout: "stable-diffusion.cpp: um único binário nativo, sem Python.",
    installed: "Instalado",
    install: "Instalar",
    installing: "Instalando…",
    model: "Modelo",
    api: "API",
    apiHint:
      "Não existe uma API comum para imagens como existe para chat, então não dá para detectá-la pela URL.",
    openaiCompatible: "Compatível com OpenAI",
    checkpoint: "Checkpoint (opcional)",
    checkpointPlaceholder: "Deixe em branco para usar o que estiver carregado",
    keySaved: "Há uma chave salva.",
    noKey: "Nenhuma chave salva.",
    auto: "Desenhar capas automaticamente",
    autoHint:
      "Põe uma capa na fila depois de cada geração de música. Vem desativado: o modelo de imagem usa a mesma VRAM que o modelo de áudio está ocupando, então isto roda depois que o áudio termina, nunca antes.",
    onDisk: "já está no seu disco",
    sizeAcross: { one: "{size} em {count} arquivo", many: "{size} em {count} de arquivos", other: "{size} em {count} arquivos" },
    custom: "Personalizado",
    recommended: "Recomendado",
    filesNotFound: "Arquivos não encontrados",
    download: "Baixar",
    active: "Ativo",
    use: "Usar",
    deleteModel: "Excluir {name}",
  },

  endpoints: {
    description:
      "Envie a geração para um servidor que você já usa (LocalAI, um servidor de fala compatível com OpenAI, um gateway) ou para um provedor como ElevenLabs ou fal com a sua própria chave, em vez de rodar o modelo aqui. Cada endpoint aparece nos seletores de modelo junto com os seus modelos locais.",
    none: "Nenhum endpoint ainda.",
    tasks: {
      sfx: "Efeitos sonoros",
      music: "Música",
      speech: "Fala",
    },
    offNetwork: "Fora da rede",
    enable: "Ativar {name}",
    disable: "Desativar {name}",
    edit: "Editar {name}",
    remove: "Excluir {name}",
    removedDetail: "Os sons já criados com ele continuam na biblioteca.",
    add: "Adicionar endpoint",
    addTitle: "Adicionar um endpoint",
    about:
      "O Mirli envia o corpo abaixo à URL por POST e espera receber áudio, ou um JSON com o áudio ou um link para ele. WAV é lido diretamente; MP3, FLAC e outros formatos precisam do ffmpeg nesta máquina.",
    startFrom: "Começar de",
    pickPreset: "Escolha uma predefinição (opcional)",
    presetGroups: {
      own: "Um servidor seu",
      hosted: "Sua conta em um provedor (cobrada por ele)",
    },
    apiDocs: "Documentação da API",
    billed:
      "Isto usa a sua própria conta em {host}. O provedor cobra de você por geração, inclusive em “Testar”. O Mirli não fica com nenhuma parte e nunca vê a fatura. <link>Preços do provedor</link>",
    name: "Nome",
    usedFor: "Usado para",
    id: "Id",
    idTaken: "Outro endpoint já tem este id.",
    idInvalid: "Só letras minúsculas, números e hifens.",
    idHint: "Os sons criados com ele registram o modelo como endpoint:{id}. Não muda depois de salvo.",
    url: "URL",
    outside:
      "<host>{host}</host> está fora desta máquina e da sua rede local. Os prompts, as letras e os clipes de voz que você usar com este endpoint são enviados para lá, e é esse serviço que decide o que guarda e o que cobra.",
    keySaved: "Há uma chave salva. Deixe em branco para mantê-la.",
    keySentAs: "Enviada como {header}: {prefix}…",
    keyHeader: "Cabeçalho da chave",
    beforeKey: "Antes da chave",
    beforeKeyNothing: "Nada",
    bodyTemplate: "Modelo do corpo",
    variables: "Variáveis: um campo que fica vazio não entra na requisição",
    longestClip: "Clipe mais longo (segundos)",
    responsePath: "Caminho na resposta (só JSON)",
    responsePathPlaceholder: "Em branco quando a resposta é o áudio",
    responsePathTitle: "Onde o áudio em base64, ou um link para o arquivo de áudio, fica em uma resposta JSON",
    voices: "Vozes",
    voicesHint: "Separadas por vírgula; a primeira é a padrão. Preenchem {{voice}}.",
    showInPickers: "Mostrar nos seletores de modelo",
    test: "Testar",
    testedMono: "Recebidos {seconds} s de áudio a {khz} kHz, mono.",
    testedChannels: {
      one: "Recebidos {seconds} s de áudio a {khz} kHz, {count} canal.",
      many: "Recebidos {seconds} s de áudio a {khz} kHz, {count} de canais.",
      other: "Recebidos {seconds} s de áudio a {khz} kHz, {count} canais.",
    },
  },

  storage: {
    copyDataDir: "Copiar o caminho do diretório de dados",
    copyFailed: "Não foi possível copiar para a área de transferência",
    profilesHint:
      "Troque de perfil pelo botão no cabeçalho para apontar o app para outra biblioteca. Os modelos e runtimes baixados ficam na raiz da instalação e são compartilhados por todos os perfis.",
    browse: "Procurar",
    soundsPickerHint:
      "Pastas na máquina que roda o Mirli, que é onde o áudio é gravado. Se a pasta escolhida ainda não existir, ela é criada.",
    changeWeights: "Alterar em “Pasta de modelos”",
  },

  folder: {
    title: "Escolha uma pasta",
    home: "Início",
    up: "Acima",
    upLabel: "Ir para a pasta acima",
    readFailed: "Não foi possível ler essa pasta",
    empty: "Nenhuma pasta aqui. Use-a como está, ou digite um nome abaixo para criar uma dentro dela.",
    folder: "Pasta",
    notWritable: "Talvez o servidor não consiga gravar aqui.",
    use: "Usar esta pasta",
    newIn: "Nova pasta em {parent}",
    usePath: "Usar {path}",
    add: "Adicionar",
  },

  interface: {
    languageSystem: "Sistema ({language})",
    languagePartial: "Tradução parcial",
    languageFailed: "Não foi possível mudar o idioma",
    backgrounds: {
      smoke: "Fumaça",
      liquid: "Líquido",
      gradient: "Gradiente",
      pixel: "Pixel",
      none: "Nenhum",
    },
  },

  updates: {
    title: "Atualizações",
    automatic: "Instalar atualizações automaticamente",
    forcedOff: "Desativado por MIRLI_UPDATE_CHECK=0 no ambiente deste servidor.",
    onByDefault: "Vem ativado. Desative e o Mirli não envia absolutamente nada.",
    sends:
      "<b>O que ele envia.</b> Uma requisição a <code>{host}</code> com dois valores: a versão que você usa ({version}) e a sua plataforma, por exemplo <code>win32-x64</code>. Sem conta, sem ID de instalação, sem cookies e nada sobre seus sons, prompts ou arquivos. A resposta informa a versão mais recente. Enquanto isto está ativado, o Mirli também consulta a cada 15 minutos o número de estrelas do projeto no GitHub, para o botão de estrela na barra superior; essa requisição não leva nada e não é contada.",
    keeps:
      "<b>O que o projeto guarda.</b> Uma contagem por dia, por versão e plataforma, que nos diz mais ou menos quantas cópias estão em uso e em quais versões. Como em qualquer requisição web, o servidor pode ver o seu endereço IP; ele não é armazenado. Reiniciar não envia uma segunda requisição no mesmo dia.",
    available: "O Mirli {latest} está disponível. Você tem a versão {current}.",
    seeChanges: "Ver o que mudou",
    latest: "Você está na versão mais recente ({current}).",
    failed: "A última verificação não deu certo.",
    never: "Ainda não verificado.",
    checked: "Verificado {when}.",
    checkNow: "Verificar agora",
    checking: "Verificando…",
  },

  telemetry: {
    endpoint: "Endpoint do coletor OTLP/HTTP",
    about:
      "Os traces vão para <code>/v1/traces</code> e as métricas para <code>/v1/metrics</code> (Jaeger, Tempo, Honeycomb e o OTel Collector entendem esse formato). O registro das chamadas fica na página <link>Agentes</link>.",
    exporting: "Exportando para <code>{endpoint}</code>",
    exportingEnv: "Exportando para <code>{endpoint}</code> (de OTEL_EXPORTER_OTLP_ENDPOINT)",
    off: "Sem exportação. Defina um endpoint para ativar.",
    envWins:
      "OTEL_EXPORTER_OTLP_ENDPOINT está definido no ambiente do servidor e tem prioridade sobre este campo.",
  },

  danger: {
    tokenCleared: "Token do Hugging Face apagado",
    tokenClearedDetail: "Os downloads de repositórios com acesso restrito falham até você salvar outro.",
    tokenClearFailed: "Não foi possível apagar o token",
    setupWillRun: "A configuração inicial vai abrir de novo",
    setupWillRunDetail: "Ela só abre sozinha quando não há nenhum modelo instalado.",
    clearToken: "Apagar token",
    runSetup: "Repetir configuração",
    completed: "Concluída em {date}.",
    notCompleted: "Ainda não concluída.",
  },
};

export default settings;
