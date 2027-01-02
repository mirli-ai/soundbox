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
  mastering: {
    link: "给歌曲做母带",
    seo: {
      title: "在自己的电脑上免费做母带处理 | Mirli",
      description:
        "用同样的响度试听一首歌的三种母带：温暖、均衡和明亮。然后在自己的电脑上处理你的混音，无需上传。",
    },
    title: "给歌曲做母带",
    lede: "选择音色和响度，Mirli 会生成一份母带版本，你的混音保持不变。",
    demo: {
      song: "门廊灯光之歌",
      version: "版本",
    },
    versions: {
      original: { name: "你的混音", does: "歌曲生成时的样子。" },
      warm: { name: "温暖", does: "低频更饱满，高频更柔和，压缩更紧。" },
      balanced: { name: "均衡", does: "轻度压缩，稍微加宽，接近混音。" },
      bright: { name: "明亮", does: "高频更多，声场更宽，低频稍微收一点。" },
    },
    note: "这里四个版本的响度相同，你比较的是音色，而不是音量。这首歌是我们在 Mirli 里用 ACE-Step 1.5 做的。",
    steps: {
      title: "操作方法",
      items: [
        "打开一个声音的菜单，选择“母带处理”。",
        "选择 温暖、均衡或明亮，再选响度：低、中或高。",
        "播放时在原版和母带之间切换。Studio 的“导出”里也有同样的选项。",
      ],
    },
    questions: [
      {
        question: "响度选多少合适？",
        answer:
          "中档目标是 -14 LUFS，低档 -16，高档 -11。无论选哪个，真峰值都不会超过 -1 dBTP。",
      },
      {
        question: "这是 AI 吗？",
        answer: "不是。它是一组调好的均衡器、压缩器、立体声宽度控制和限制器，在你的电脑上运行，不上传任何内容。",
      },
      {
        question: "能修好糟糕的混音吗？",
        answer: "不能。如果人声太小，请先改混音。如果歌曲已经完成，可以拆成分轨，再重新平衡。",
      },
    ],
    links: { stems: "混合歌曲分轨", music: "听听用 Mirli 做的音乐" },
  },
  stems: {
    link: "混合歌曲分轨",
    seo: {
      title: "分轨混音器：调高或调低歌曲人声 | Mirli",
      description:
        "把歌曲拆成分轨，分别调节音量、静音或单独播放。可以直接在本页试用混音器。免费，在你的电脑上运行。",
    },
    title: "混合歌曲分轨",
    lede: "把歌曲拆开，然后调低人声、静音，或只听人声。满意后保存混音。",
    demo: {
      song: "门廊灯光之歌",
      vocals: "人声",
      instrumental: "伴奏",
      volume: "{stem}音量",
      mute: "静音",
      solo: "独奏",
    },
    note: "这首歌是我们在 Mirli 里用 ACE-Step 1.5 做的，并用 Mel-Band RoFormer 拆分。",
    steps: {
      title: "操作方法",
      items: [
        "打开一首曲目，点击“拆分为分轨”。",
        "在“分轨”下点击播放，为每条分轨设置音量、静音和独奏。",
        "点击“保存此混音”存成新的声音，或点击“下载分轨”下载包含所有部分的 zip。",
      ],
    },
    questions: [
      {
        question: "现在的版本能做什么？",
        answer: "它可以拆分歌曲，并同时播放各条分轨，每条都能静音。新增的是音量、独奏、保存混音和下载 zip。",
      },
      {
        question: "会得到几条分轨？",
        answer:
          "取决于模型。Mel-Band RoFormer 把歌曲分成人声和其余部分。HTDemucs 会给出人声、鼓、贝斯和其他，但它的权重仅限研究用途。",
      },
      {
        question: "什么歌都可以用吗？",
        answer: "请使用你自己的歌，或你获准处理的歌。拆分一首歌不会让你获得它的任何权利。",
      },
    ],
    links: { splitter: "浏览器里的免费中置与两侧分离工具", mastering: "给歌曲做母带" },
  },
  gameExport: {
    link: "导出到游戏引擎",
    seo: {
      title: "为 Godot、Unity 和 Unreal 导出声音 | Mirli",
      description:
        "试听四个游戏音效，看看 Mirli 如何为 Godot、Unity、Unreal、网页和移动端导出，并下载文件在自己的项目里试用。",
    },
    title: "为你的引擎准备好的声音",
    lede: "选择引擎，Mirli 会用适合导入的格式和相应的文件名导出你的声音。下载一个素材包，在项目里试试。",
    demo: {
      preset: "导出预设",
      web: "网页",
      mobile: "移动端",
      mono: "单声道",
      stereo: "声道与原版相同",
      ffmpeg: "需要 ffmpeg",
      download: "下载 {preset} 文件",
    },
    note: "每个 zip 都是 Mirli 导出的原样内容，并带有列出所有文件的 manifest.json。这些声音是我们用 Stable Audio 3 做的。",
    steps: {
      title: "操作方法",
      items: [
        "在声音库里把列表筛选到你要的声音，然后点击“导出”。",
        "选择一个预设，按需修改。",
        "点击“导出”。文件会一起放进一个新文件夹。",
      ],
    },
    questions: [
      {
        question: "这些设置从哪里来？",
        answer:
          "主要来自各引擎的官方手册。Godot 建议短音效用 WAV，并说大多数可以用单声道；Unreal 推荐 16 位文件。",
      },
      {
        question: "可以修改预设吗？",
        answer: "可以。在导出窗口里改好设置，存成你自己的预设。",
      },
      {
        question: "音乐呢？",
        answer: "Godot 还有一个音乐预设，导出为 OGG Vorbis，立体声曲目保持立体声。",
      },
      {
        question: "还需要安装别的东西吗？",
        answer: "只有 MP3 和 OGG 文件需要，也就是网页、移动端和 Godot 音乐预设。Mirli 用 ffmpeg 写入这些文件，但不自带 ffmpeg。WAV 可以直接使用。",
      },
      {
        question: "我的循环导出后还能循环吗？",
        answer: "导出的文件不保留循环点。需要循环时，请从声音库下载该声音的 WAV。",
      },
    ],
    links: { loops: "制作无缝循环", games: "Mirli 游戏开发专页" },
  },
};
