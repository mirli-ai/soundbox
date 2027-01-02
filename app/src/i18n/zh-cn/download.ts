import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "下载 Windows、macOS 和 Linux 版 Mirli | Mirli",
    description:
      "下载适用于 Windows 10/11、macOS 或 Linux 的 Mirli 桌面应用。免费开源，无需账号。模型在应用内下载。",
  },
  hero: {
    latest: "最新版",
    free: "免费开源",
    headline: ["免费开源的", "ElevenLabs 和 Suno 替代品"],
    lede: "音效、音乐和语音。",
    downloadMirli: "下载 Mirli",
    oneInstaller: "一个安装包，全部搞定",
    everyPlatform: "所有平台",
    cloud: "没有 GPU？试试 Mirli Cloud",
  },
  star: "在 GitHub 上加星",
  installers: {
    label: "安装",
    title: "选择你的平台",
    body: "一个安装包，所需的一切都在里面。模型会在你第一次使用时从应用内下载。Mirli 以前叫 Soundbox。",
    yours: "你的系统",
    latestRelease: "最新版本",
    windows:
      "安装包尚未签名，Windows 可能会弹出警告。请依次点击<b>更多信息</b>和<b>仍要运行</b>。",
    mac:
      "打开 .dmg，把应用拖到<b>应用程序</b>文件夹。应用已签名，并通过 Apple 公证。",
    linux:
      "用 Linux？<latest>最新版本</latest>提供 AppImage 和 .deb。旧版本可在<releases>发布页面</releases>找到。",
  },
  cloud: {
    soon: "即将推出",
    title: "没有显卡？",
    body: "Mirli Cloud 替你运行模型，在浏览器或应用里都能用，按实际用量付费。加入候补名单，开放时我们只会给你发一封邮件。",
    cta: "加入候补名单",
  },
  proof: {
    label: "包含什么",
    title: "看它如何工作",
    body: "30 秒快速了解这款应用，附 GitHub 实时数据。",
    video:
      "30 秒看懂 Mirli：输入提示词，听到音效、音乐和语音，切换模型",
    stars: "GitHub 星标",
    downloads: "安装包总下载量",
    latestDownloads: "{version}：{count} 次",
    forks: "Fork",
    inside: {
      app: "<title>桌面应用</title> <rest>及其本地服务器。任何数据都不会离开你的电脑。</rest>",
      engine: "<title>audio.cpp</title> <rest>原生引擎，无需安装 Python。</rest>",
      mcp: "<title>MCP 服务器</title> <rest>让 Claude Code 和 Cursor 也能生成声音。</rest>",
    },
  },
  outro: {
    title: "开放构建。",
    body: "阅读代码、提交 issue、发起 pull request。点个星标，能帮下一个人找到它。",
    issues: "Issues",
  },
  timeline: {
    label:
      "Mirli Studio 时间线：四条轨道上是生成的音效，包括一段环境音铺底、脚步声、门和玻璃的撞击声，以及两段设计过的渐强音效，随着播放头移动按时间排列。",
    window: "Studio：你生成的每个声音，都在这里编排",
  },
  siteVideo: {
    fallback: "下载视频",
  },
};

export default download;
