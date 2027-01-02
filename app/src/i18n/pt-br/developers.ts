import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "Mirli para desenvolvedores e agentes de IA: servidor MCP, API HTTP e instalação",
    description:
      "Tudo o que um agente de IA precisa para instalar e controlar o Mirli, em uma página: instalação no desktop, via Docker e a partir do código-fonte, configuração MCP para Claude Code, Cursor, VS Code e Codex, todas as ferramentas MCP, a API HTTP com curl, variáveis de ambiente e limites de hardware.",
  },
  hero: {
    eyebrow: "Desenvolvedores · para agentes de IA",
    title: "Tudo o que um agente precisa para rodar o Mirli",
    summary:
      "O Mirli é um app gratuito e de código aberto (MIT) que gera efeitos sonoros, música, fala e vozes clonadas na sua própria máquina a partir de modelos de pesos abertos. A inferência roda localmente pelo motor audio.cpp, em um backend NVIDIA, Apple ou CPU, então não há conta, chave de API nem custo por geração. Um único processo de servidor local atende a interface desktop e web, uma API HTTP e um servidor MCP, todos em 127.0.0.1:17494, e todo resultado é um arquivo WAV no disco com caminho absoluto.",
    identifiers:
      "Alguns identificadores mantiveram o nome antigo e são o que você digita: as ferramentas MCP são <code>soundbox.*</code>, a CLI é <code>soundbox</code> e a imagem é <code>{image}</code>. As variáveis de ambiente são <code>MIRLI_*</code>; os nomes antigos <code>SOUNDBOX_*</code> continuam funcionando e são os únicos que a 0.5.0 e anteriores leem. Versão {version}.",
    connect: "Conectar o servidor MCP",
    markdown: "Esta página em Markdown",
  },
  facts: [
    { label: "Servidor" },
    { label: "Endpoint MCP", value: "`{url}` (Streamable HTTP)" },
    { label: "Verificação de saúde" },
    {
      label: "Autenticação",
      value:
        "Nenhuma por padrão; o servidor escuta só no loopback. Defina `MIRLI_API_TOKEN` para exigir `Authorization: Bearer <token>`.",
    },
    { label: "Saída", value: "Arquivos WAV no disco local, devolvidos como caminhos absolutos" },
    { label: "Licença", value: "MIT (o app). Cada modelo tem a própria licença." },
    { label: "Imagem Docker", value: "`{image}:latest` (amd64), `:cuda` para NVIDIA" },
    { label: "Código-fonte" },
  ],
  nav: {
    label: "Nesta página",
  },
  sections: {
    install: "Instalação",
    connect: "Conectar o servidor MCP",
    tools: "Ferramentas MCP ({count})",
    api: "API HTTP",
    env: "Variáveis de ambiente",
    limits: "Hardware e limites",
    docs: "Documentação completa",
  },
  copy: {
    step: "Copiar: {title}",
    config: "Copiar a configuração do {client}",
    configFile: "Copiar o arquivo de configuração do {client}",
  },
  install: {
    intro:
      "Três caminhos. Os três terminam no mesmo servidor em 127.0.0.1:17494, que também é o servidor MCP.",
    paths: {
      desktop: {
        title: "App desktop (Windows, macOS)",
        when: "A máquina da própria pessoa, com Windows 10/11 x64 ou macOS (Apple silicon ou Intel).",
        steps: [
          "Baixe o instalador para a máquina em https://mirli.app/download/ (a release mais recente no GitHub: um `x64-setup.exe`, um `aarch64.dmg` ou um `x64.dmg`) e execute. O app traz o próprio Node e o próprio servidor.",
          "O instalador do Windows ainda não é assinado, então a primeira abertura mostra o SmartScreen. Um agente não consegue passar por isso; peça à pessoa que confirme. O app para macOS é assinado e autenticado pela Apple.",
          "Com o app aberto, o servidor responde em `127.0.0.1:17494`:",
        ],
      },
      docker: {
        title: "Docker (servidor Linux, NAS, GPU alugada)",
        when: "Uma máquina sem interface gráfica. Servidor e interface web em um só contêiner, sem app desktop. As imagens prontas são só amd64.",
        steps: [
          "Imagem para CPU, com a porta publicada só no loopback:",
          "GPU NVIDIA (precisa do NVIDIA Container Toolkit e de um driver com suporte a CUDA 12.9, 575 ou mais recente nas GeForce):",
          "O runtime do audio.cpp já vem na imagem. Baixe um modelo dentro do contêiner:",
          "Cada release também recebe uma tag de versão (`:vX.Y.Z`, `:vX.Y.Z-cuda`). Não há autenticação a menos que `MIRLI_API_TOKEN` esteja definido, então nunca publique `0.0.0.0:17494` sem um token ou um proxy com autenticação. Acessar `/mcp` por qualquer nome que não seja localhost exige esse nome em `MIRLI_ALLOWED_HOSTS`.",
        ],
      },
      source: {
        title: "A partir do código-fonte (Linux ou qualquer sistema)",
        when: "Desktops Linux, desenvolvimento ou arm64. Precisa de Node 22.12+ e git. A CLI não é publicada no npm.",
        steps: [
          "Clone, compile, instale o runtime do audio.cpp para esta máquina e inicie o servidor:",
          "`npx mirli` inicia o servidor na porta 17494 e serve o app web no mesmo endereço. `npx mirli --help` lista os subcomandos.",
        ],
      },
    },
    rulesTitle: "Regras para um agente que instala o Mirli",
    rules: [
      "Verifique o hardware primeiro. `GET /api/health` informa `device` (`cuda`, `metal` ou `cpu`), `gpu_name`, `vram_total_mb` e `vram_free_mb`.",
      "Diga quanto cada modelo custa antes de baixá-lo: `GET /api/models` dá `vram_estimate_mb`, `license.name` e `license.commercial` (`yes`, `conditional` ou `no`). Espere um sim.",
      "Nunca aceite a licença de um modelo em nome da pessoa.",
      "Reaproveite pesos já instalados; eles ficam em `~/.mirli/models` e são compartilhados por todos os perfis.",
      "Não mude configurações de rede nem de firewall. O servidor escuta no loopback e não precisa de nada aberto.",
    ],
    walkthrough: "O passo a passo completo: <link>docs/INSTALL-AGENT.md</link>.",
  },
  connect: {
    intro:
      "Um endpoint, <code>{url}</code>, via Streamable HTTP, sem chave por padrão. O app ou o servidor <code>soundbox</code> precisa estar rodando.",
    orIn: "Ou em {where}:",
    source: "Sintaxe da <docs>documentação do {client}</docs>.",
    clients: {
      "claude-code": {
        where: "Rode em um terminal",
        note: 'Adicione `--scope user` para disponibilizar em todos os projetos. Com um token de acesso, adicione `--header "Authorization: Bearer <token>"`.',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (todos os projetos) ou `.cursor/mcp.json` (um projeto)",
        install: "Adicionar ao Cursor",
      },
      vscode: {
        where: "Rode em um terminal",
        file: "`.vscode/mcp.json`",
        install: "Adicionar ao VS Code",
      },
      codex: {
        where: "Rode em um terminal",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "Rode em um terminal",
        file: "`~/.gemini/settings.json` (`httpUrl` é Streamable HTTP; `url` significaria SSE)",
      },
      zed: {
        where: "O `settings.json` do Zed",
      },
      stdio: {
        where: "`claude_desktop_config.json`, ou a configuração MCP do próprio cliente",
        note: "O arquivo de configuração do Claude Desktop aceita servidores stdio, e os conectores personalizados dele se conectam a partir da nuvem da Anthropic, que não alcança 127.0.0.1. A ponte stdio repassa as chamadas para o servidor em execução e não carrega modelos. Ela precisa de um checkout do código-fonte depois de `npm run build` e de um caminho absoluto, e cobre seis ferramentas: `generate`, `enhance_prompt`, `list_models`, `list_sounds`, `get_sound` e `delete_sound`. Use HTTP para o resto. `MIRLI_URL` e `MIRLI_API_TOKEN` a apontam para outro servidor.",
      },
    },
    notes: [
      "O servidor MCP roda dentro do processo principal do Mirli. Não há daemon separado: se o app ou o servidor `soundbox` está rodando, as ferramentas estão lá; se não, a conexão falha.",
      "A URL não tem barra no final.",
      "O nome do servidor nas configurações acima (`soundbox`) é o rótulo do lado do cliente; as ferramentas se chamam `soundbox.*` seja qual for o nome que você der.",
      "A geração é serial: uma GPU, um job por vez. Chamadas em paralelo entram na fila. Use `variations` para várias versões de uma mesma ideia.",
      "As chamadas de ferramenta esperam até o áudio estar no disco e devolvem caminhos absolutos, então não há id de job para consultar via MCP.",
      "As licenças são por modelo. `mirli.list_models` informa `commercial_use` como yes, conditional ou no; confira antes de gerar para trabalho comercial.",
      "Skills opcionais para agentes vêm com o servidor: `mirli skills install` as copia para `~/.claude/skills/` (`--target cursor` para `~/.cursor/skills/`).",
    ],
  },
  tools: {
    intro:
      "Lida do código-fonte do servidor no momento do build, então esta lista é o que o servidor registra. As descrições são as que o servidor envia ao modelo. <code>?</code> marca um argumento opcional. O passo a passo por grupos está na <reference>referência MCP</reference>.",
    noArgs: "Sem argumentos.",
  },
  api: {
    intro:
      "O mesmo servidor, sem MCP. Útil em scripts, engines de jogos e qualquer coisa que não seja um cliente MCP.",
    rules: [
      "URL base `http://127.0.0.1:17494`, JSON na entrada e na saída.",
      "O cabeçalho `Host` precisa ser `localhost`, `127.0.0.1` ou `[::1]` (ou um nome em `MIRLI_ALLOWED_HOSTS`); qualquer outro recebe `403`. Isso bloqueia DNS rebinding.",
      "`POST`, `PUT`, `PATCH` e `DELETE` em `/api/` precisam de `Content-Type: application/json` (ou de um tipo de áudio bruto nos uploads) ou de um cabeçalho `X-Soundbox`; sem isso, recebem `403`.",
      "Com `MIRLI_API_TOKEN` definido, `/api/*`, `/v1/*`, `/mcp`, `/files` e `/artwork` exigem `Authorization: Bearer <token>`; `GET /api/health` continua aberto.",
    ],
    examples: [
      {
        title: "Está rodando, e em que hardware?",
        text: "Versão, `device` (`cuda`, `metal` ou `cpu`), nome da GPU, VRAM, modelo carregado e tamanho da fila. Continua aberto mesmo com um token definido.",
      },
      {
        title: "Quais modelos existem?",
        text: "Todos os modelos ativados, com `status` (`installed`, `loaded`, …), licença, `max_duration_s` e `vram_estimate_mb`.",
      },
      {
        title: "Baixar um modelo",
        text: "Devolve `202 { job_id }`. Um POST sem corpo JSON precisa do cabeçalho `X-Soundbox`.",
      },
      {
        title: "Gerar e receber o WAV em uma só chamada",
        text: "`POST /api/render` executa um job, espera e responde `200 audio/wav`. O corpo é o de `/api/generate` ou de `/api/speak`. `400` para entrada inválida, `429` quando a fila está cheia.",
      },
      {
        title: "Enfileirar uma geração e acompanhar o job",
        text: "`POST /api/generate` devolve `202 { job_id }`. Consulte `GET /api/jobs/{id}` (ou `GET /api/jobs/{id}/events` para server-sent events) até `status` ser `done`, depois leia `result.sounds`.",
      },
      {
        title: "Encontrar um som e o arquivo dele",
        text: "`GET /api/sounds` busca na biblioteca; cada som traz `path` (absoluto) e `duration_s`.",
      },
      {
        title: "Transmitir a fala enquanto é gerada",
        text: '`POST /api/speak/stream` envia server-sent events com PCM de 16 bits em base64, ou PCM bruto com `format: "pcm"`. Não é um job: ocupa a GPU, nunca entra na fila (`409` quando ocupada) e fechar a conexão cancela a geração.',
      },
    ],
    reference: "Todas as rotas, com corpos e respostas: <link>a referência da API HTTP</link>.",
  },
  env: {
    intro: "Lidas da tabela da <link>página de variáveis de ambiente</link> no momento do build.",
  },
  limits: [
    { label: "GPU NVIDIA", value: "CUDA. Alguns GB de VRAM bastam para os modelos verificados; o MiniMax Music 3 pede cerca de 10 GB." },
    { label: "Apple silicon", value: "Metal, com instaladores para Apple silicon e Intel." },
    {
      label: "GPU AMD ou Intel",
      value: "Roda na CPU a menos que `MIRLI_AUDIOCPP_BACKEND=vulkan` esteja definido. O Vulkan ainda não foi confirmado nos modelos verificados.",
    },
    { label: "Sem GPU", value: "Funciona, devagar: um clipe que leva segundos na GPU leva minutos na CPU." },
    { label: "Disco", value: "Os pesos de cada modelo têm de um a dez gigabytes e ficam em `~/.mirli/models`." },
    { label: "Duração do clipe", value: "`duration_s` de 0,5 a 300, limitado ao `max_duration_s` de cada modelo (veja `mirli.list_models`)." },
    { label: "Concorrência", value: "Um job por vez em uma GPU; o resto entra na fila. Streams nunca entram na fila e respondem `409` quando a GPU está ocupada." },
    { label: "Gerações longas", value: "`/api/render` mantém a requisição aberta. Atrás de um proxy com timeout de ~100 s, use `/api/generate` e acompanhe o job." },
    { label: "Plataformas", value: "Instaladores de desktop para Windows 10/11 x64, macOS e Linux x64 (AppImage, .deb). Linux arm64 roda a partir do código-fonte ou via Docker. As imagens Docker são só amd64." },
  ],
  docs: {
    items: [
      { label: "Instalar com um agente de programação", blurb: "O guia passo a passo escrito para um agente." },
      { label: "Instalação", blurb: "A CLI, os backends do audio.cpp, modelos, Docker, tokens de acesso, todas as variáveis de ambiente." },
      { label: "Referência MCP", blurb: "Todas as ferramentas com argumentos, a ponte stdio, telemetria, skills." },
      { label: "API HTTP", blurb: "Todas as rotas, regras de requisição, formatos de job e de modelo." },
      { label: "Fala em streaming", blurb: "Streams de fala em SSE e PCM bruto, com exemplos de cliente." },
      { label: "audio.cpp", blurb: "O motor nativo, seus backends e como escolher um." },
      { label: "Modelos", blurb: "Todos os modelos que ele roda, com a licença de cada um." },
    ],
    filesTitle: "Arquivos legíveis por máquina",
    files: [
      "O mesmo conteúdo, em Markdown puro.",
      "Um mapa selecionado do site para modelos de linguagem (llmstxt.org).",
      "Esta página mais a documentação de MCP, API e instalação em um só arquivo.",
      "A entrada do servidor no MCP Registry.",
      "Como compilar, testar e alterar o código, para agentes de programação.",
    ],
  },
};

export default developers;
