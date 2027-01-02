import type { agentsText } from "../../en/app/agents";
import type { TranslationOf } from "../../messages";

const agents: TranslationOf<typeof agentsText> = {
  title: "Agentes",
  intro:
    "O Mirli foi feito para ser operado por agentes de IA via MCP, não só por este app. Esta página é o centro de controle: quem se conectou, o que chamou e como foi.",

  stats: {
    calls: "Chamadas (24h)",
    callsHint: "{count} no total",
    sounds: "Sons via MCP",
    soundsHint: "na biblioteca",
    active: "Agentes ativos",
    activeHint: "Total que já se conectou: {count}",
    errors: "Erros",
    errorsHint: "última chamada {when}",
  },

  tabs: {
    overview: "Visão geral",
    skills: "Skills",
  },

  connect: {
    title: "Conectar um agente",
    http: "HTTP com streaming (recomendado)",
    copyEndpoint: "Copiar o endpoint MCP",
    copyClaude: "Copiar o comando claude mcp add",
    stdio: "Ponte stdio (clientes sem transporte HTTP)",
    copyStdio: "Copiar o comando stdio",
    stdioAbout:
      "Encaminha tudo a este servidor por HTTP em vez de carregar modelos por conta própria, então as chamadas feitas por ela também aparecem abaixo, marcadas como <code>stdio</code>.",
    unavailable:
      "Este servidor não oferece conexão para agentes. Para operar o Mirli pelo Claude Code ou por outro cliente MCP, rode-o no seu próprio computador.",
  },
  copied: "Copiado",

  skills: {
    title: "Skills",
    about:
      "O Mirli vem com skills que ensinam um agente conectado a usá-lo bem: escrever prompts para modelos de texto para áudio, conferir licenças, sonorizar um projeto inteiro. Instale uma vez e qualquer agente que leia skills desta máquina passa a usá-las.",
    installed: "Instalada",
    none: "Nenhuma skill incluída foi informada.",
    target: "Destino da instalação",
    chooseTarget: "Escolha um destino",
    targetNotFound: "{name} (não encontrado)",
    installAll: "Instalar todas as skills",
    terminal: "Ou pelo terminal: <code>soundbox skills install</code>",
  },

  clients: {
    title: "Agentes conectados",
    empty:
      "Nenhum agente se conectou ainda. Adicione o endpoint acima ao seu cliente e chame <code>mirli.list_models</code> para testar.",
    active: "ativo",
    seen: "visto {when}",
    calls: { one: "<n>{count}</n> chamada", many: "<n>{count}</n> de chamadas", other: "<n>{count}</n> chamadas" },
    sounds: { one: "<n>{count}</n> som", many: "<n>{count}</n> de sons", other: "<n>{count}</n> sons" },
    sessions: { one: "<n>{count}</n> sessão", many: "<n>{count}</n> de sessões", other: "<n>{count}</n> sessões" },
    errors: { one: "{count} erro ({rate}%)", many: "{count} de erros ({rate}%)", other: "{count} erros ({rate}%)" },
  },

  telemetry: {
    offer:
      "Quer ver as chamadas MCP no Jaeger, no Honeycomb ou em outro backend OTLP? Defina um endpoint de coletor em <link>Configurações</link>, sem instalar mais nada.",
    exporting: "Exportando traces e métricas para <code>{endpoint}</code>",
  },

  calls: {
    title: "Chamadas recentes",
    live: "Ao vivo",
    search: "Buscar chamadas…",
    noMatches: "Nenhuma chamada corresponde a “{query}”.",
    empty: "Nada ainda. As chamadas feitas pelo endpoint MCP acima aparecem aqui em tempo real.",
    unknownClient: "desconhecido",
    transport: "<name>transporte:</name> {value}",
    session: "<name>sessão:</name> <code>{value}</code>",
    job: "<name>tarefa:</name> <code>{value}</code>",
  },
};

export default agents;
