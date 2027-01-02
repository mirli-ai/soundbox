import type { onboardingText } from "../../en/app/onboarding";
import type { TranslationOf } from "../../messages";

const onboarding: TranslationOf<typeof onboardingText> = {
  title: "设置 Mirli",
  introSimple: "无需下载，只要选择在哪里渲染。",
  introFull: "回答几个问题，然后在后台下载。",
  steps: {
    where: "运行位置",
    connect: "连接",
    intent: "制作内容",
    licence: "许可证",
    models: "模型",
    extras: "附加功能",
  },
  skip: "跳过设置",
  start: "开始",
  installAndStart: "安装并开始",
  startWithNothing: "不安装，直接开始",
  downloading: "正在后台下载",
  downloadingHint: "可在“模型”页面查看进度。",
  openModels: "模型",

  where: {
    intro: "Mirli 可以在这台电脑上运行模型，也可以把每次渲染交给在别处运行的模型。",
    foundGpu: "检测到 {gpu}。",
    foundGpuWithMemory: "检测到 {gpu}，显存 {gb} GB。",
    here: "在这台电脑上",
    hereSuggested: "在这台电脑上（推荐）",
    hereHint: "免费且私密。需要下载 1 到 10 GB 的模型，并配备性能足够的显卡。",
    elsewhere: "在别处",
    elsewhereSuggested: "在别处（推荐）",
    elsewhereHint: "无需下载，任何电脑都能用。使用你自己运行的服务器，或用你自己的密钥连接托管 API。",
    elsewhereHintWith:
      "无需下载，任何电脑都能用。使用你自己运行的服务器、用你自己的密钥连接托管 API，或使用 {option}。",
    changeLater: "你可以随时在“设置 → 使用方式”中更改。",
  },

  connect: {
    add: "添加端点",
    orAdd: "或添加端点",
    hint: "让 Mirli 连接你自己运行的服务器，或用你自己的密钥连接 ElevenLabs、fal 等托管 API。服务商会按每次渲染向你收费，你的提示词也会发送给该服务。",
    setUp: "设置端点",
  },

  intent: {
    intro:
      "Mirli 可以在你自己的电脑上运行 46 个开放权重模型，目前磁盘上还没有任何模型。选择你想制作的内容，我们会为每一项安装一个模型，其余的可以以后再添加。",
    many: "可以多选。",
    labels: { sfx: "音效", music: "音乐", voice: "语音与声音" },
    hints: {
      sfx: "拟音、撞击声、界面点击声、环境音",
      music: "纯音乐、循环、带人声的歌曲",
      voice: "旁白、角色台词、克隆声音",
    },
  },

  usage: {
    intro: "这里的模型采用不同的许可证，有些禁止出售用它生成的内容。只需告诉我们一次，我们就只推荐符合的模型。",
    personal: "个人项目",
    personalHint: "学习、试验，以及不用于出售的内容。所有模型都可以选。",
    commercial: "要出售或用于商业产品的作品",
    commercialHint: "游戏、客户的视频，以及任何商用内容。我们会跳过禁止商用的模型。",
    note: "这只影响我们的推荐，以后你仍然可以在“模型”页面安装任何模型。",
  },

  models: {
    intro: "每项一个模型，根据你对许可证的选择和你的硬件挑选。模型会在后台下载，你可以关闭此窗口，先四处看看。",
    hardwareGpu: "{gpu} · {gb} GB 显存，已按此容量挑选模型。",
    hardwareOther: "在 {device} 上运行，已挑选最轻量的模型。",
    install: {
      sfx: "安装音效模型",
      music: "安装音乐模型",
      voice: "安装语音与声音模型",
    },
    model: "模型",
    noneFit: "目录中目前没有符合该选择的模型。“模型”页面列出了所有模型及其许可证。",
    reasons: {
      installed: "已在你的电脑上，无需下载。",
      licence: "{licence}，你可以出售用它制作的内容。",
      lightest: "这里最轻量的选择，没有 GPU 也能运行。",
      fitsNamed: "约需 {gb} GB 显存，你的 {gpu} 可以轻松运行。",
      fits: "约需 {gb} GB 显存，你的 GPU 可以轻松运行。",
    },
  },

  extras: {
    intro: "Mirli 还有两项功能，各需要再下载一个模型。两项都是可选的，也都和其他功能一样在本机运行。",
    assistant: "提示词助手",
    assistantHint: "把“吓人的音效”这样的描述改写成模型真正能理解的提示词，还能写歌词，并在 Studio 聊天中回答问题。",
    artwork: "图像",
    artworkHint: "为你制作的曲目绘制封面，为你保存的声音绘制头像，由本地的小型图像模型完成。",
    downloaded: "已下载",
    downloads: "需下载 {size}",
    extraDownload: "需额外下载",
    later: "以后可以在“设置”中开启这两项功能。",
  },
};

export default onboarding;
