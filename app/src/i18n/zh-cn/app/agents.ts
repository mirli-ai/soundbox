import type { agentsText } from "../../en/app/agents";
import type { TranslationOf } from "../../messages";

const agents: TranslationOf<typeof agentsText> = {
  title: "智能体",
  intro:
    "Mirli 专为由 AI 智能体通过 MCP 操控而设计，而不只是通过这个应用使用。这个页面就是它们的控制中心：谁连接过、调用了什么、结果如何。",

  stats: {
    calls: "调用次数（24 小时）",
    callsHint: "累计 {count} 次",
    sounds: "通过 MCP 生成的音频",
    soundsHint: "在作品库中",
    active: "活跃的智能体",
    activeHint: "累计连接过 {count} 个",
    errors: "错误",
    errorsHint: "上次调用：{when}",
  },

  tabs: {
    overview: "概览",
    skills: "技能",
  },

  connect: {
    title: "连接智能体",
    http: "Streamable HTTP（推荐）",
    copyEndpoint: "复制 MCP 端点",
    copyClaude: "复制 claude mcp add 命令",
    stdio: "Stdio 桥接（适用于不支持 HTTP 传输的客户端）",
    copyStdio: "复制 stdio 命令",
    stdioAbout:
      "它通过 HTTP 转发到此服务器，自身不加载模型，因此经由它的调用仍会显示在下方，并标记为 <code>stdio</code>。",
    unavailable:
      "此服务器不提供智能体连接。要从 Claude Code 或其他 MCP 客户端操控 Mirli，请在你自己的电脑上运行它。",
  },
  copied: "已复制",

  skills: {
    title: "技能",
    about:
      "Mirli 自带智能体技能，教已连接的智能体如何用好它：为文本转音频模型编写提示词、检查许可证、为整个项目完成全套音效制作。只需安装一次，任何从这台电脑读取技能的智能体都能使用。",
    installed: "已安装",
    none: "没有可用的自带技能。",
    target: "安装目标",
    chooseTarget: "选择目标",
    targetNotFound: "{name}（未找到）",
    installAll: "安装所有技能",
    terminal: "或在终端中运行：<code>soundbox skills install</code>",
  },

  clients: {
    title: "已连接的智能体",
    empty:
      "还没有智能体连接过。将上方的端点添加到你的客户端，然后调用 <code>mirli.list_models</code> 进行检查。",
    active: "活跃",
    seen: "上次出现：{when}",
    calls: { other: "<n>{count}</n> 次调用" },
    sounds: { other: "<n>{count}</n> 个音频" },
    sessions: { other: "<n>{count}</n> 个会话" },
    errors: { other: "{count} 个错误（{rate}%）" },
  },

  telemetry: {
    offer:
      "想在 Jaeger、Honeycomb 或其他 OTLP 后端中查看 MCP 调用？在<link>设置</link>中填写收集器端点即可，无需额外安装。",
    exporting: "正在将追踪和指标导出到 <code>{endpoint}</code>",
  },

  calls: {
    title: "最近的调用",
    live: "实时",
    search: "搜索调用…",
    noMatches: "没有与“{query}”匹配的调用。",
    empty: "还没有内容。通过上方 MCP 端点进行的调用会实时显示在这里。",
    unknownClient: "未知",
    transport: "<name>传输方式：</name>{value}",
    session: "<name>会话：</name><code>{value}</code>",
    job: "<name>任务：</name><code>{value}</code>",
  },
};

export default agents;
