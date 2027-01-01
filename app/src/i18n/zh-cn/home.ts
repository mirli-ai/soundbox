import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title: "Mirli：免费的本地 ElevenLabs 和 Suno 替代品，用 AI 生成音效、音乐和语音",
    description:
      "免费开源的 ElevenLabs 和 Suno 替代品，在你自己的 GPU 上运行：AI 音效、带歌词的音乐、文本转语音和声音克隆。无需账号，没有点数，可离线使用，并为 Claude Code 和 Cursor 提供 MCP 服务器。",
  },
  hero: {
    title: "用 AI 创作音乐、音效和语音",
    lede: "在浏览器中运行开放模型，无需账号或点数。",
    tryWeb: "在浏览器中试用",
    desktop: "下载桌面版",
    stars: { other: "{count} 个 GitHub 星标" },
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "用 AI 生成音效、音乐和语音",
    line: "AI 音效、音乐和语音，在你自己的电脑上生成。",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "音效",
      music: "音乐",
      voices: "语音",
      audiobooks: "有声书",
      gpu: "在你的 GPU 上运行",
      offline: "离线可用",
      openSource: "开源",
    },
  },
  studio: {
    eyebrow: "Studio",
    title: "在一条时间线上编排一切",
    body: "把音效、音乐和台词放到多轨时间线上，添加效果，最后混音导出为一个文件。",
    cta: "查看 Studio",
  },
  agents: {
    eyebrow: "智能体",
    title: "让编程智能体来做声音",
    body: "Mirli 内置 MCP 服务器，Claude Code、Cursor 或任何 MCP 客户端都能生成音频，并把文件直接放进你的项目。先启动应用，然后运行：",
    connect: "连接智能体",
    reference: "API 和 MCP 参考",
    skills: "也可以把整件事交给它。Mirli 为 Claude Code 提供三个智能体技能，只需一句“给我的游戏加上声音”，就能得到所需音效的清单，每个都会生成并接入项目。你只需检查它做了什么。<watch>观看 Claude Code 在 Godot 游戏中完成这一切</watch>。",
  },
  compare: {
    eyebrow: "对比",
    title: "Mirli 还是托管服务",
    body: "开放模型用一致性换来了自主权。",
    hosted: "托管服务（ElevenLabs、Suno 等）",
    rows: {
      runsOn: ["运行在", "他们的 GPU", "你的电脑"],
      cost: ["费用", "订阅或点数", "你的电费"],
      models: ["模型", "闭源、调校过、表现稳定", "开放权重，质量因模型而异"],
      rights: [
        "输出权利",
        "他们的服务条款",
        "生成它的模型的许可证，事先就会告诉你",
      ],
      offline: ["离线", "不支持", "支持，下载权重后即可"],
      source: ["源码", "闭源", "MIT"],
    },
    note: "各家托管服务不尽相同，条款也会变，所以这里只做大致比较。如果你只想要一个调校好的声音，不想做任何配置，托管服务更适合你。",
  },
  faq: {
    eyebrow: "常见问题",
    title: "常见问题",
    more: "更多内容见<docs>文档</docs>和<models>模型页面</models>。",
    items: {
      free: {
        question: "真的免费吗？",
        answer:
          "应用采用 MIT 许可证，没有账号，也没有点数计费。模型权重是另一回事：每个模型都有自己的许可证，其中有几个禁止商用，下载前会显示许可证。",
      },
      gpu: {
        question: "需要 GPU 吗？",
        answer:
          "几 GB 显存就能跑已验证的模型，MiniMax Music 3 需要约 10 GB。没有独立显卡也能用，只是很慢：在 GPU 上几秒钟的音频，在 CPU 上要几分钟。",
      },
      offline: {
        question: "能离线使用吗？",
        answer:
          "可以，下载权重后即可。生成在你的电脑上进行，不会上传任何内容。它唯一主动发出的请求是每天检查一次新版本，只发送版本号和平台信息。你可以在 Settings 里关闭。",
      },
      commercial: {
        question: "生成的内容能用于商业项目吗？",
        answer:
          "这取决于生成该声音的模型的许可证，而不是应用本身。Models 页面会在下载前显示每个许可证，无法确认许可证的模型一律按非商用处理。这不构成法律建议：发布之前请先阅读许可证。",
      },
      mac: {
        question: "能在 Mac 上运行吗？",
        answer:
          "提供 Apple 芯片和 Intel Mac 的安装包，也有 Windows 10 和 11 的安装包。Linux 同样有安装包，格式为 AppImage 或 .deb。",
      },
      models: {
        question: "支持哪些模型？",
        answer:
          "有四个模型经过端到端验证并默认启用：Stable Audio 3.0 SFX、Stable Audio 3.0 Small Music、ACE-Step 1.5 Turbo 和 MiniMax Music 3。另外还有 63 个可以在 Models 页面开启，下载前都会显示各自的许可证。",
      },
      renamed: {
        question: "它以前是不是叫 Soundbox？",
        answer:
          "是的。Mirli 的前身就是 Soundbox，同一个应用换了新名字。已有的安装、设置和音频库都照常使用；soundbox 命令、soundbox.* MCP 工具和 GitHub 仓库暂时还沿用旧名。",
      },
    },
  },
  download: {
    eyebrow: "下载",
    title: "下载 Mirli",
    body: "Windows 或 macOS 各一个安装包。第一次选择某个模型时，会在应用内下载。安装包目前还没有签名，所以首次启动时需要你确认。",
    agentLabel: "或者让智能体帮你安装",
    agentPrompt: "按照以下指南在这台电脑上安装 Mirli，并确认它能正常运行：",
    readme: "阅读 README",
    guide: "安装指南",
  },
  cloud: {
    eyebrow: "Mirli Cloud · 即将推出",
    title: "没有显卡？用 Mirli Cloud",
    body: "我们替你运行模型。在浏览器或 Mirli 应用里生成音效、音乐和语音，按实际用量付费。加入候补名单，开放时我们只会给你发一封邮件。",
    cta: "加入候补名单",
  },
  footer: {
    licenceLead: "Mirli 采用 MIT 许可证，模型权重则不是。",
    licence:
      "每个模型都有自己的许可证，其中有几个禁止商用。Mirli 按你的指示从 Hugging Face 下载权重，不会再分发。你能如何使用生成的声音，由生成它的模型的许可证决定。",
    label: "页脚",
    elsewhere: "其他链接",
    waitlist: "Mirli Cloud 候补名单",
    models: "模型与许可证",
    api: "API 与 MCP",
    press: "媒体资料包",
    investors: "投资者",
    privacy: "隐私",
    install: "安装",
    guides: "指南",
    elevenlabs: "ElevenLabs 替代品",
    suno: "Suno 替代品",
    sfx: "音效生成器",
    gameAudio: "游戏音频",
    games: "免费游戏音频",
    voiceovers: "文本转语音与声音克隆",
    languages: "语言",
  },
};

export default home;
