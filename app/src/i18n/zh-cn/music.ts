import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "免费 AI 音乐生成器：歌曲和纯音乐 | Mirli",
    description:
      "用文本提示词生成纯音乐和带歌词的歌曲。Mirli 是一款免费开源的 AI 音乐生成器。试听 {count} 首完整曲目，从乡村、雷鬼动到 K-pop 和漂移 phonk，每首都附有生成它的确切提示词。",
    breadcrumb: "音乐",
  },
  rail: {
    music: "音乐",
    genres: "曲风",
    links: {
      overview: "概览",
      library: "曲库",
      craft: "如何写提示词",
    },
    cta: {
      title: "自己做一首",
      body: "这里的每条提示词都可以复制、修改，再重新生成。",
      action: "打开生成器",
    },
  },
  player: {
    play: "播放 {title}",
    pause: "暂停 {title}",
    copyCurrent: "复制这首曲目的提示词",
  },
  hero: {
    eyebrow: "免费 · 开源 · 在你的电脑上运行",
    title: "免费 AI 音乐生成器",
    lede:
      "描述一首曲子，就能得到一段纯音乐，或者一首唱出你歌词的完整歌曲。每个示例都附有生成它的提示词。",
    generate: "自己生成",
    browse: "浏览曲库",
  },
  listen: {
    title: "试听",
    all: { other: "全部 {count} 首" },
    madeWith: "使用 {models} 制作。",
  },
  genres: {
    title: "按曲风浏览",
  },
  how: {
    title: "如何使用",
    more: "如何写提示词",
    steps: {
      describe: {
        label: "描述曲子",
        body: "用平实的话写出曲风、乐器、速度和情绪。",
      },
      lyrics: {
        label: "添加歌词",
        body: "可选。标出主歌和副歌，模型就会唱出来。",
      },
      render: {
        label: "开始生成",
        body: "在你自己的电脑上免费生成，无需账号，也不按首收费。",
      },
    },
  },
  faq: {
    title: "常见问题",
    items: {
      free: {
        question: "真的免费吗？",
        answer:
          "是的。Mirli 采用 MIT 许可证，音乐模型在你自己的电脑上运行，所以没有账号、订阅，也没有点数制度。",
      },
      commercial: {
        question: "生成的音乐可以商用吗？",
        answer:
          "这取决于生成它的模型，每首曲目都注明了所用模型。ACE-Step 1.5 采用 MIT 许可证，没有收入门槛。Stable Audio 3.0 Small Music 在年收入低于 100 万美元时可免费商用。",
      },
      vocals: {
        question: "能唱我写的歌词吗？",
        answer:
          "可以。ACE-Step 1.5 和 MiniMax-Music3 能读取歌词并唱出来。这里的歌曲用英语、西班牙语、葡萄牙语和韩语演唱。",
      },
      hardware: {
        question: "需要什么硬件？",
        answer:
          "Stable Audio 3.0 Small Music 需要约 2.4 GB 显存，ACE-Step 1.5 Turbo 约 7.1 GB，XL 模型约 14 GB。所有模型也都能在 CPU 上运行，只是更慢。",
      },
    },
  },
  closing: {
    body: "下一首，自己来做吧。",
    download: "下载 Mirli",
  },
};

export default music;
