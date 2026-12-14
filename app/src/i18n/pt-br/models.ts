import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "Modelos de áudio de pesos abertos: especificações e licenças | Mirli",
    description:
      "Modelos de áudio de pesos abertos para efeitos sonoros, música, fala e separação de stems ({total} no total), rodando localmente pelo audio.cpp, sem Python. A análise da licença de cada um, com as fontes.",
  },
  title: "Todos os modelos que o Mirli roda",
  lede: "O Mirli não treina modelos. Ele roda modelos de pesos abertos feitos por outras pessoas ({total} no total: efeitos sonoros, música, fala e separação de stems) na sua própria máquina, pelo audio.cpp. Esta página registra o que a leitura da licença de cada um encontrou, com um link para cada fonte consultada.",
  stats: {
    total: "modelos no catálogo",
    listed: "ativados por padrão; os demais são opcionais",
    nonCommercial: "não comerciais: você não pode vender o que eles geram",
    unconfirmed: "com licença não confirmada",
  },
  install: "Instalar o Mirli",
  whatIs: "O que é o Mirli",
  footer:
    "Categorias: {categories}. Cada entrada leva ao repositório e à licença do próprio modelo. Confira essas fontes primárias antes de confiar em um resumo daqui.",
  categories: {
    sfx: {
      label: "Efeitos sonoros",
      blurb: "Texto para áudio: foley, impactos, ambiência. Foi para isso que o Mirli foi criado.",
    },
    music: {
      label: "Música",
      blurb:
        "Texto para música, em parte guiada por letra, em parte capaz de estender ou regerar um clipe que você já tem.",
    },
    voice: {
      label: "Voz",
      blurb:
        "Texto para fala e conversão de voz. As licenças aqui são as mais restritivas do catálogo, e as questões de consentimento, as mais delicadas.",
    },
    utility: {
      label: "Utilitários",
      blurb: "Não são geradores. Eles pegam um áudio que você já tem e o separam em stems.",
    },
  },
  status: {
    optIn: {
      label: "Opcional",
      title: "Catalogado, mas oculto até você ativá-lo em Settings.",
    },
    verified: {
      label: "Rodado aqui",
      title:
        "Alguém aqui rodou este modelo de ponta a ponta no Mirli. Não é uma afirmação sobre qualidade nem sobre licença.",
    },
    untested: {
      label: "Não testado aqui",
      title: "Catalogado a partir do model card e do carregador, mas nunca rodado de ponta a ponta aqui.",
    },
  },
  licence: {
    yes: { label: "Uso comercial permitido", short: "Comercial OK" },
    conditional: { label: "Uso comercial: há condições", short: "Condicional" },
    no: { label: "Apenas uso não comercial", short: "Não comercial" },
    unknown: { label: "Termos não confirmados", short: "Não confirmada" },
  },
  engine: {
    title: "Todos os modelos daqui rodam pelo audio.cpp",
    about:
      "O <repo>audio.cpp</repo> é um motor de inferência em C++ baseado no ggml (o equivalente em áudio do llama.cpp), com backends CUDA, HIP/ROCm, Metal, Vulkan e CPU. Tem licença Apache-2.0 e é um projeto independente sobre o qual o Mirli é construído.",
    noPython:
      "A consequência prática é o motivo de esta lista ser como é: <strong>não há Python no caminho da inferência</strong>. Nada de torch fixado por modelo, nada de virtualenv por modelo, nada de wheel CUDA para casar com o seu driver. Um binário nativo, um arquivo GGUF quantizado por modelo, e adicionar um modelo é uma entrada no catálogo, não uma nova árvore de dependências. É por isso que uma lista tão longa dá para manter.",
    github: "audio.cpp no GitHub",
    gguf: "As conversões GGUF no Hugging Face",
    howMirli: "Como o Mirli o usa",
  },
  licenceNote:
    "Os detalhes de licença nestas páginas resumem os documentos de origem indicados nos links, verificados pela última vez em {date}. Não são aconselhamento jurídico, e o Mirli não tem vínculo com os autores de nenhum modelo: os pesos são baixados do Hugging Face com a conta e sob os termos do próprio usuário. Os nomes de empresas e modelos identificam de quem é o trabalho e pertencem aos seus donos. O texto da licença no link é o que vale; o uso comercial deve ser conferido com ele, modelo a modelo, antes de qualquer lançamento.",
  taglines: {
    "stable-audio-3-sfx":
      "O modelo padrão de efeitos sonoros: estéreo a 44,1 kHz, oito passos, cerca de 2,5 GB de VRAM.",
    "stable-audio-3-small-music":
      "Mesmo carregador e mesmo consumo do modelo de SFX, mas ajustado para música.",
    "ace-step":
      "Gera vocais cantados. Destilado para amostragem em poucos passos e o único modelo da lista que estende, faz cover e repinta trechos.",
    "minimax-music3":
      "Guiado por letra, ~10 GB de VRAM, e a única entrada que carrega um pacote de cinco componentes.",
    "ace-step-base":
      "O modelo do qual o turbo foi destilado. Mais lento, pede guidance mais alto, teto de qualidade maior.",
    "ace-step-xl-turbo": "O tamanho XL do ACE-Step 1.5, ainda com oito passos por geração.",
    "stable-audio-3-medium":
      "O irmão de 2B dos modelos Small: o dobro de VRAM, mesmo carregador, mesma licença.",
    heartmula: "Geração de música Apache-2.0. Ainda não rodado aqui.",
    "minimax-h3":
      "~36 GB de VRAM e uma licença que exclui nominalmente EUA, UE, Reino Unido e Coreia do Sul.",
    "htdemucs-sep": "Quatro stems: voz, bateria, baixo e o resto. Código MIT, pesos só para pesquisa.",
    "bs-roformer-sep":
      "Código de referência MIT. A licença do checkpoint não é declarada em lugar nenhum na origem.",
    "mel-band-roformer-sep":
      "O irmão para separação de voz. Marcado como MIT pelo autor, mas só nos metadados do repositório.",
    vibevoice: "Licença MIT, até dez minutos de fala.",
    kokoro: "54 vozes integradas, download de 190 MB, Apache-2.0. Sem clonagem.",
    chatterbox: "MIT puro, sem teto de receita, sem restrição de acesso.",
    "fish-audio": "Só pesquisa e uso não comercial. Uso comercial exige um acordo por escrito.",
    "index-tts2":
      "O repositório no Hugging Face não declara licença. Considere que vale o acordo da bilibili.",
    "index-tts2-5": "Uso comercial liberado abaixo de 100M de usuários mensais ou RMB 1bn de receita.",
    "higgs-audio-tts":
      "Não comercial por padrão, com uma exceção que permite a criadores monetizar se derem o crédito.",
    vevo2: "Código MIT, pesos CC-BY-NC-ND. Você roda os pesos, então é não comercial.",
    "neutts-2e":
      "Duas fontes dão duas licenças diferentes. Esta página segue a mais restritiva: teto de receita de $5M.",
    "supertonic-3": "~800 MB de VRAM, licença Open RAIL-M com suas restrições de uso.",
    dramabox: "~21 GB de VRAM, teto de receita de $10M e resultados que você não pode usar para treinar.",
    omnivoice: "Código Apache-2.0, pesos CC-BY-NC. Não comercial.",
    "seed-vc": "A única entrada copyleft daqui: GPL-3.0 tanto no código quanto nos pesos.",
    rvc: "MIT no código e nos pesos. Componentes incluídos não foram verificados à parte.",
    "miocodec-vc": "~700 MB de VRAM. MIT. Na origem, é um codec.",
    "confucius4-tts": "Apache-2.0, 14 idiomas, clonagem de voz e nenhuma cláusula de consentimento.",
    "inflect-micro-v2": "9,36M de parâmetros, ~400 MB, uma voz sintética fixa. Apache-2.0.",
    voxcpm2: "Apache-2.0 nos pesos e no código, e o model card diz que uso comercial é permitido.",
    "moss-tts-local": "A metade de 4B do par da OpenMOSS. Apache-2.0, ~8,6 GB de VRAM.",
    "moss-tts-nano": "100M de parâmetros, ~600 MB de VRAM, o mesmo Apache-2.0 do irmão de 4B.",
    miotts: "Apache-2.0 sobre uma base Apache-2.0, então sem restrições herdadas.",
    "irodori-tts-500m-v3": "O Irodori compacto: MIT, ~1,5 GB de VRAM.",
    "irodori-tts-600m-v3-voicedesign":
      "Descreva a voz em palavras, sem precisar de clipe. MIT e com marca d'água.",
    "irodori-tts-v4-small": "O Irodori mais novo disponível aqui. O model card aponta para um mais recente.",
    "dots-tts-soar": "Apache-2.0 e sem restrição de acesso, uma das três variantes do dots.tts aqui.",
    "dots-tts-mf": "Apache-2.0, com o texto da licença no link do model card.",
    "dots-tts-edit": "Os irmãos são Apache-2.0. Este declara 'other' e não cita nenhuma.",
    "qwen3-tts-0-6b-base": "O Qwen3 TTS pequeno. Apache-2.0, sem restrição de acesso, ~2,5 GB.",
    "qwen3-tts-1-7b-base": "O modelo base maior do Qwen3 TTS. Apache-2.0, sem restrição de acesso, ~3,3 GB.",
    "qwen3-tts-1-7b-customvoice":
      "Clona uma voz a partir de uma referência. Apache-2.0, sem cláusula de consentimento.",
    "qwen3-tts-1-7b-voicedesign": "Descreva a voz em texto; sem clonagem. Apache-2.0, sem restrição de acesso.",
    "pocket-tts":
      "26 vozes nomeadas, pesos CC-BY-4.0 e uma licença separada para cada voz.",
    "pocket-tts-german": "O pacote em alemão. Mesma licença dos pesos, mesma ressalva por voz.",
    "pocket-tts-italian": "O pacote em italiano. Mesma licença dos pesos, mesma ressalva por voz.",
    "pocket-tts-portuguese":
      "O pacote em português. Mesma licença dos pesos, mesma ressalva por voz.",
    "pocket-tts-spanish": "O pacote em espanhol. Mesma licença dos pesos, mesma ressalva por voz.",
  },
};

export default models;
