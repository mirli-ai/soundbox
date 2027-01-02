/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "下个版本推出",
    notYet: "目前的下载版本还没有这个功能。",
    guide: "阅读指南",
    questions: "常见问题",
    more: "更多",
    loading: "加载中",
    failed: "声音加载失败，请重试。",
  },
  voiceDesign: {
    link: "用文字描述声音",
    seo: {
      title: "AI 声音设计：写下描述，马上试听 | Mirli",
      description:
        "写下你想要的声音，试听三个符合描述的嗓音。留下喜欢的那个，在 Mirli 里随处使用。免费开源，在你自己的电脑上运行。",
    },
    title: "用文字描述声音",
    lede: "写下你想要的声音。Mirli 会用三个不同的嗓音读一句话，你留下喜欢的那个。",
    demo: "我们要的五个声音",
    takes: "一段描述，三个版本",
    take: "版本 {n}",
    note: "这些都是 VoxCPM2 的真实输出。每段描述我们从三个版本里选了一个，并统一了音量。",
    steps: {
      title: "制作方法",
      items: [
        "在 Voice Lab 打开 Describe，写下你想要的年龄、音高、语速和情绪。",
        "试听三个版本。如果都不合适，换个词再试一次。",
        "给喜欢的声音起个名字并保存。在 Mirli 里任何需要选声音的地方都能用它。",
      ],
    },
    questions: [
      {
        question: "哪些模型可以做到？",
        answer:
          "我们测试过的是 VoxCPM2。它会说 30 种语言，并能一直用它创造的声音朗读。Qwen3 TTS VoiceDesign 支持 10 种语言，Irodori VoiceDesign 模型用于日语。",
      },
      {
        question: "可以把声音用在我要出售的作品里吗？",
        answer: "用 VoxCPM2 可以。它采用 Apache 2.0 许可证，允许商用。其他模型有各自的条款，列在各模型的页面上。",
      },
      {
        question: "我的编程智能体能做吗？",
        answer: "可以。通过 MCP 使用 mirli.design_voice 工具；自己写代码的话，用 POST /api/voices/design。",
      },
    ],
    links: { voices: "试听内置声音" },
  },
  loops: {
    link: "无缝循环",
    seo: {
      title: "音效和环境声的无缝循环 | Mirli",
      description:
        "制作不间断重复的雨声、引擎声和室内环境声。先对比循环版和普通版，再在自己的电脑上免费制作。",
    },
    title: "没有断点的循环",
    lede: "雨声、引擎、隔壁房间的炉火。打开 Loop，声音的结尾会接回开头，想播多久就播多久。",
    demo: {
      sound: "声音",
      setting: "循环设置",
      on: "Loop 开",
      off: "Loop 关",
    },
    sounds: {
      campfire: "篝火",
      engine: "轮机舱",
      rain: "雨",
      cave: "山洞",
    },
    note: "两次用的是同一个提示词，也都设为重复播放。关掉 Loop，你能听到声音淡出后重新开始。",
    steps: {
      title: "制作方法",
      items: [
        "打开“音效”标签页，描述一个持续的声音，比如风声或机器声。",
        "把时长设为 2 秒以上，然后点击 Loop。",
        "生成后，在播放器里点击“重复播放此音频”，听它循环。",
      ],
    },
    questions: [
      {
        question: "在我的游戏引擎里能循环吗？",
        answer:
          "WAV 文件自带循环点，能读取循环点的引擎导入后就会循环。在 Godot 4 中，导入时让 Loop Mode 保持 Detect From WAV。",
      },
      {
        question: "为什么循环的长度和我要的不一样？",
        answer: "Mirli 会寻找结尾和开头衔接得最好的位置，所以可能略短或略长。这里我们要了 8 秒雨声，得到的是 7 秒。",
      },
      {
        question: "已有的声音能做成循环吗？",
        answer: "可以。在波形上拖动，再点击“设置循环”，标出要重复的部分。这只是做标记，不会让接缝更平滑。",
      },
    ],
    links: { sfx: "浏览音效", library: "免费声音库" },
  },
};
