import type { onboardingText } from "../../en/app/onboarding";
import type { TranslationOf } from "../../messages";

const onboarding: TranslationOf<typeof onboardingText> = {
  title: "Configurar o Mirli",
  introSimple: "Nada para baixar: escolha para onde vão as gerações.",
  introFull: "Algumas perguntas, e depois ele baixa tudo em segundo plano.",
  steps: {
    where: "Onde roda",
    connect: "Conectar",
    intent: "O que você cria",
    licence: "Licença",
    models: "Modelos",
    extras: "Extras",
  },
  skip: "Pular configuração",
  start: "Começar",
  installAndStart: "Instalar e começar",
  startWithNothing: "Começar sem nada",
  downloading: "Baixando em segundo plano",
  downloadingHint: "Acompanhe o progresso na página Modelos.",
  openModels: "Modelos",

  where: {
    intro: "O Mirli pode rodar modelos neste computador ou enviar cada geração a modelos que rodam em outro lugar.",
    foundGpu: "Encontramos {gpu}.",
    foundGpuWithMemory: "Encontramos {gpu} com {gb} GB de memória de vídeo.",
    here: "Neste computador",
    hereSuggested: "Neste computador (sugerido)",
    hereHint: "Gratuito e privado. Baixa modelos de 1 a 10 GB e precisa de uma boa placa de vídeo.",
    elsewhere: "Em outro lugar",
    elsewhereSuggested: "Em outro lugar (sugerido)",
    elsewhereHint:
      "Nada para baixar, funciona em qualquer computador. Use um servidor seu ou uma API hospedada com a sua própria chave.",
    elsewhereHintWith:
      "Nada para baixar, funciona em qualquer computador. Use um servidor seu, uma API hospedada com a sua própria chave ou {option}.",
    changeLater: "Você pode mudar isso quando quiser em Configurações → Instalação.",
  },

  connect: {
    add: "Adicionar um endpoint",
    orAdd: "Ou adicione um endpoint",
    hint: "Aponte o Mirli para um servidor seu ou para uma API hospedada, como ElevenLabs ou fal, com a sua própria chave. O provedor cobra de você por geração. Seus prompts são enviados a esse serviço.",
    setUp: "Configurar um endpoint",
  },

  intent: {
    intro:
      "O Mirli roda 46 modelos de pesos abertos na sua própria máquina, e nenhum deles está no seu disco ainda. Escolha o que você quer criar e instalaremos um modelo para cada item. Os demais você pode adicionar depois.",
    many: "Escolha quantos quiser.",
    labels: { sfx: "Efeitos sonoros", music: "Música", voice: "Fala e vozes" },
    hints: {
      sfx: "Foley, impactos, cliques de interface, ambiência",
      music: "Faixas instrumentais, loops, músicas com vocal",
      voice: "Narração, falas de personagens, vozes clonadas",
    },
  },

  usage: {
    intro:
      "Os modelos daqui têm licenças diferentes, e algumas proíbem vender o que eles produzem. Responda uma vez e só recomendaremos modelos adequados.",
    personal: "Projetos pessoais",
    personalHint: "Estudo, experimentos, coisas que você não vende. Todos os modelos entram na lista.",
    commercial: "Algo que vou vender ou publicar",
    commercialHint: "Um jogo, o vídeo de um cliente, qualquer coisa comercial. Vamos pular os modelos que proíbem isso.",
    note: "Isto só orienta o que sugerimos. Você ainda pode instalar qualquer modelo depois, na página Modelos.",
  },

  models: {
    intro:
      "Um modelo para cada item, escolhido pela sua resposta sobre licença e pelo seu hardware. Eles baixam em segundo plano: você pode fechar isto e começar a explorar.",
    hardwareGpu: "{gpu} · {gb} GB de VRAM: as sugestões cabem nela.",
    hardwareOther: "Rodando em {device}: as sugestões são as opções mais leves.",
    model: "Modelo",
    install: {
      sfx: "Instalar um modelo de efeitos sonoros",
      music: "Instalar um modelo de música",
      voice: "Instalar um modelo de fala e vozes",
    },
    noneFit:
      "Nada no catálogo atende a essa resposta agora. A página Modelos lista tudo, com a licença de cada um.",
    reasons: {
      installed: "Já está na sua máquina, nada para baixar.",
      licence: "{licence}: você pode vender o que criar com ele.",
      lightest: "A opção mais leve daqui, então roda sem GPU.",
      fitsNamed: "Cerca de {gb} GB de VRAM: cabe com folga em {gpu}.",
      fits: "Cerca de {gb} GB de VRAM: cabe com folga na sua GPU.",
    },
  },

  extras: {
    intro:
      "Duas coisas que o Mirli faz e que precisam de mais um download cada. As duas são opcionais e rodam localmente, como todo o resto.",
    assistant: "Assistente de prompt",
    assistantHint:
      "Transforma “som assustador” no tipo de prompt ao qual estes modelos realmente respondem, escreve letras e responde no chat do estúdio.",
    artwork: "Imagens",
    artworkHint:
      "Capas para as faixas que você cria e avatares para as vozes que salva, desenhados por um pequeno modelo de imagem local.",
    downloaded: "Já baixado",
    downloads: "Download de {size}",
    extraDownload: "Download extra",
    later: "Você pode ativar qualquer um deles depois em Configurações.",
  },
};

export default onboarding;
