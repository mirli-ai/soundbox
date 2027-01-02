import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "Gerador gratuito de música com IA: canções e instrumentais | Mirli",
    description:
      "Crie instrumentais e músicas com letra a partir de um prompt de texto. O Mirli é um gerador de música com IA gratuito e de código aberto. Ouça {count} faixas completas, do country e do reggaeton ao K-pop e ao drift phonk, com o prompt exato por trás de cada uma.",
    breadcrumb: "Música",
  },
  rail: {
    music: "Música",
    genres: "Gêneros",
    links: {
      overview: "Visão geral",
      library: "Biblioteca",
      craft: "Como escrever o prompt",
    },
    cta: {
      title: "Crie a sua",
      body: "Todo prompt daqui é seu para copiar, editar e gerar de novo.",
      action: "Abrir o gerador",
    },
  },
  player: {
    play: "Tocar {title}",
    pause: "Pausar {title}",
    copyCurrent: "Copiar o prompt desta faixa",
  },
  hero: {
    eyebrow: "Gratuito · Código aberto · Roda na sua máquina",
    title: "Gerador gratuito de música com IA",
    lede:
      "Descreva uma faixa e receba um instrumental, ou uma música completa cantando a sua letra. Cada exemplo vem com o prompt que o gerou.",
    generate: "Gerar a sua",
    browse: "Ver a biblioteca",
  },
  listen: {
    title: "Ouvir",
    all: { one: "Ver {count} faixa", other: "Ver as {count} faixas" },
    madeWith: "Feitas com {models}.",
  },
  genres: {
    title: "Explorar por gênero",
  },
  how: {
    title: "Como funciona",
    more: "Como escrever o prompt",
    steps: {
      describe: {
        label: "Descreva",
        body: "Gênero, instrumentos, andamento e clima, em palavras simples.",
      },
      lyrics: {
        label: "Adicione a letra",
        body: "Opcional. Marque o verso e o refrão, e o modelo canta os dois.",
      },
      render: {
        label: "Gere a faixa",
        body: "Na sua própria máquina, de graça, sem conta e sem cobrança por faixa.",
      },
    },
  },
  faq: {
    title: "Perguntas",
    items: {
      free: {
        question: "É gratuito mesmo?",
        answer:
          "Sim. O Mirli tem licença MIT e os modelos de música rodam na sua própria máquina, então não há conta, assinatura nem sistema de créditos.",
      },
      commercial: {
        question: "Posso usar a música comercialmente?",
        answer:
          "Depende do modelo que a gerou, e cada faixa informa o seu modelo. O ACE-Step 1.5 é MIT, sem limite de receita. O Stable Audio 3.0 Small Music é gratuito para uso comercial abaixo de USD $1M de receita anual.",
      },
      vocals: {
        question: "Ele consegue cantar a minha letra?",
        answer:
          "Sim. O ACE-Step 1.5 e o MiniMax-Music3 recebem uma letra e a cantam. As músicas daqui são cantadas em inglês, espanhol, português e coreano.",
      },
      hardware: {
        question: "De que hardware eu preciso?",
        answer:
          "O Stable Audio 3.0 Small Music precisa de cerca de 2,4 GB de memória de vídeo e o ACE-Step 1.5 Turbo, de cerca de 7,1 GB. Os modelos XL precisam de cerca de 14 GB. Todos os modelos também rodam no processador, só que mais devagar.",
      },
    },
  },
  closing: {
    body: "A próxima é com você.",
    download: "Baixar o Mirli",
  },
};

export default music;
