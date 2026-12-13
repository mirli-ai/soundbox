import type { Messages } from "../en";

/**
 * Strings for the /press page (site/src/routes/press.tsx).
 *
 * The facts (numbers, versions, file sizes, model and font names, addresses)
 * are the page's to fill in or are written as they are; only the words around
 * them are translated. Colour names (Dusk, Paper, Ink, Chalk, Beak) are the
 * brand's own token names and stay in English in the page, and so do the
 * starter voices' names (Juno, Atlas, Sol, Pip, Marisol, Wren, Otis, Dex).
 */
const press: Messages["press"] = {
  seo: {
    title: "媒体资料包 | Mirli",
    description:
      "可直接引用的介绍、一份资料表，以及短片、截图和标志，供报道 Mirli 的人使用。Mirli 是一款在你自己的电脑上生成语音、音乐和音效的免费应用。",
    imageAlt: "Mirli 媒体资料包",
  },
  hero: {
    eyebrow: "媒体资料包",
    title: "写 Mirli、拍 Mirli，资料都在这里",
    lede: "本页所有内容都可以在报道 Mirli 时免费使用，如能注明出处，我们会很感谢。数据来自 README、模型目录以及在一台电脑上实测的结果，下面的每个文件都可以直接下载。",
    films: "短片",
    facts: "资料表",
    contact: "联系方式",
  },
  describe: {
    title: "一句话介绍",
    body: "以下几段都可以原样引用。Mirli 是一个词，M 大写。",
    copy: "复制",
    line: {
      label: "一句话",
      copyLabel: "复制这句话",
      text: "Mirli 是一款免费开源的声音工作室，用开放的 AI 模型在你自己的电脑上生成语音、音乐和音效，无需账号，也不上传任何内容。",
    },
    short: {
      label: "短介绍",
      copyLabel: "复制短介绍",
      text: "Mirli 是一款采用 MIT 许可证的免费应用，支持 Windows、macOS 和 Linux，能在你自己的电脑上生成语音、克隆声音、带人声的歌曲、纯音乐和音效。它通过原生运行时离线运行开放权重模型，所以不需要 Python，也不需要账号。可以把它看作 ElevenLabs 和 Suno 的本地替代品。",
    },
    paragraph: {
      label: "长介绍",
      copyLabel: "复制长介绍",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli 是一款免费开源的应用，支持 Windows、macOS 和 Linux，能在你自己的电脑上生成语音、音乐和音效。语音方面，它有 45 个文本转语音模型、八个开箱即用的预置声音，还能用最多五段短录音克隆声音；流式输出在 RTX 5080 上约 0.2 秒就能送出第一段音频。音乐方面，它可以根据风格提示词写纯音乐，也可以照着歌词唱出完整的歌曲，还能把一首曲子延长、换一种风格翻唱、重做其中一段，或者拆成分轨。多轨 Studio 把语音、音乐和音效放在同一条时间线上，有声书编辑器则能把一份书稿做成符合 ACX 要求的文件，每个角色都有自己的声音。所有模型都通过 C++ 运行时 audio.cpp 运行，所以不用安装 Python，任何内容都不会离开你的电脑。内置的 MCP 服务器带有 {tools} 个工具，Claude Code、Cursor 和其他智能体可以直接把声音生成到项目里。Mirli 采用 MIT 许可证；每个模型在下载前都会显示自己的许可证。",
    },
    about: {
      label: "关于 Mirli，可放在文章末尾",
      copyLabel: "复制“关于 Mirli”这段话",
      text: "Mirli 是一款免费开源的 AI 声音工作室，由 Anthony Saviano 创立。它用开放模型在用户自己的电脑上生成语音、音乐和音效，采用 MIT 许可证。Mirli 以前叫 Soundbox。mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "短片",
    body: "五部短片，每部只讲一件事。报道 Mirli 时可以完整使用，也可以剪辑后使用，如能注明出处，我们会很感谢。每部都是小于 10 MB 的 H.264 MP4，X 可以直接接受。",
    vertical: "竖屏",
    poster: "海报",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "认识 Mirli",
        goodFor:
          "逐个界面带你看一遍应用：声音、音乐、音效、时间线、有声书和智能体。由 Atlas 旁白。",
      },
      voices: {
        title: "认识配音阵容",
        goodFor:
          "八个预置声音逐一自我介绍，每个一句话。Marisol 说西班牙语。",
      },
      music: {
        title: "写一首歌",
        goodFor:
          "我们音乐页面上的《Sunday Coat》，在 Studio 中打开：分轨、效果器、钢琴卷帘，直到最终混音。",
      },
      claude: {
        title: "交给 Claude 就行",
        goodFor:
          "在 Claude 对话里安装 Mirli 插件，搭出 A Christmas Carol 中斯克鲁奇的一场戏：先配人声，再加周围的声音。",
      },
      audiobooks: {
        title: "从书稿到有声书",
        goodFor:
          "书籍编辑器里的 A Christmas Carol，由旁白、斯克鲁奇和弗雷德朗读。",
      },
      voicesVertical: {
        title: "认识配音阵容（竖屏）",
        goodFor:
          "八个声音快速打个招呼，为 Shorts、Reels 和 TikTok 剪辑。",
      },
      musicVertical: {
        title: "写一首歌（竖屏）",
        goodFor:
          "《Sunday Coat》的副歌，18 秒拆开再合上。",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "语音",
    lead: "输入一句话，Mirli 就会读出来。可以用八个预置声音之一、50 多个模型内置声音之一，或者用你自己的录音克隆出来的声音。一切都在你的电脑上运行，所以不按字符收费，也不用上传。",
    points: [
      "<b>预置阵容。</b>从第一次启动起，Voice Lab 里就有八个现成的声音：Juno（客服）、Atlas（旁白）、Sol（助眠与专注引导）、Pip（睡前故事）、Marisol（礼宾，说西班牙语）、Wren（游戏角色）、Otis（电台主持人）和 Dex（编程智能体）。它们运行在 Kokoro（Apache 2.0）和 Chatterbox（MIT）上。Wren 和 Otis 克隆自 CC0 说话人，所以没有复制任何真人的声音。",
      "<b>45 个语音模型。</b>包括 Kokoro、Chatterbox、IndexTTS 2、Fish Audio S2 Pro、VibeVoice、Higgs Audio v3、Qwen3-TTS 和 CosyVoice 3 等。",
      "<b>克隆。</b>同一位说话人的一到五段音频，可以现录，也可以上传，保存在 Voice Lab 里，在应用的任何地方都能用。",
      "<b>语气。</b>在支持的模型上，可以设定一句话怎么读：Chatterbox 的夸张程度，Qwen3-TTS 的文字指示（比如“whispering, tense”，意思是低语、紧张），IndexTTS 2 的情绪。可以按整份剧本设定，也可以逐句设定。",
      "<b>对比声音。</b>让两到四个声音并排读同一句话。",
      "<b>剧本和场景。</b>把剧本粘贴到 Studio 里，给每一句分配声音，再在下面铺上音乐和音效。",
      "<b>流式语音。</b>用 VoxCPM2 在 RTX 5080 上约 0.2 秒送出第一段音频，以 server-sent events 或原始 PCM 输出，适合游戏对白和实时智能体。",
      "<b>声音转换。</b>保留一段录音的表演，把说话人换成你克隆的某个声音（RVC、Seed-VC 等）。",
      "<b>授权同意。</b>克隆页面会提醒你，克隆别人的声音需要对方同意；成品能不能出售，则由各模型的许可证决定。",
    ],
    film: "短片：认识配音阵容",
    shots: "截图：Voice Lab、克隆声音",
  },
  music: {
    title: "音乐",
    lead: "描述一种风格，就能得到一段纯音乐；再加上歌词，就能得到一首把歌词唱出来的完整歌曲。之后还可以继续打磨：延长，换一种曲风翻唱，重做其中一段，或者拆成分轨。",
    points: [
      "<b>纯音乐和循环乐段</b>，根据风格提示词生成，有乐器标签可选，可以填写速度和调性，一次最多出四个版本。",
      "<b>带人声的歌曲</b>，根据用 [verse] 和 [chorus] 标记的歌词生成，使用 ACE-Step 或 MiniMax Music 3。提示词助手可以根据风格起草歌词。",
      "<b>延长</b>一首曲子，最长五分钟，并引导它接下来往哪里走。",
      "<b>翻唱</b>成新的风格，用滑块控制与原曲的接近程度。",
      "<b>重绘</b>其中一段，其余部分保持不变。",
      "<b>分轨。</b>把任意曲目拆成人声、鼓、贝斯和其他（HTDemucs、RoFormer），直接落到 Studio 的轨道上。",
      "<b>MIDI 转乐器。</b>弹出或画出音符，描述乐器（比如“solo violin, warm vibrato”，意思是小提琴独奏、温暖的揉弦），模型就会演奏你的旋律。还有来自 VSCO 2 Community Edition（CC0）的免费采样乐器。",
      "<b>模型。</b>ACE-Step 1.5（Turbo、Base、XL；MIT 许可证）、Stable Audio 3.0 Small 和 Medium、MiniMax Music 3、HeartMuLa。",
      "<b>先听听看。</b>mirli.app/music 上有 61 首示例曲目，每首都附有生成它的提示词。",
    ],
    film: "短片：写一首歌",
    shots: "截图：音乐",
  },
  sfx: {
    title: "音效和音效库",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "描述材质、动作和空间，就能得到拟音、游戏音效、界面音效和无缝循环的环境音，都是 WAV 文件。每个版本都保存着生成它的提示词、模型和种子，如果渲染出来是静音或者爆音，会自动重新生成。想要现成音效的话，mirli.app/sfx/library 上有 {sounds} 个免费音效，分为 {groups} 组，采用 Mirli Sound Licence，可免费商用，无需署名。",
  },
  studio: {
    title: "Studio 和有声书",
    body: "Studio 是一条多轨时间线，带效果器机架、MIDI 和钢琴卷帘，可以混音和导出。有声书编辑器可以导入 EPUB、PDF、Word 文件、网页，或者 42 本内置的公版经典之一，给每个角色分配声音，修正读音，加上会在旁白下自动压低的音乐和环境音，按 ACX 的指标为每一章做母带处理，并导出 MP3、带章节的 M4B、FLAC 或 WAV。书可以在应用里播放，文字同步高亮，也可以导出为独立的网页播放器或播客订阅源。",
  },
  agents: {
    title: "面向智能体和开发者",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli 在本地运行一个带有 {tools} 个工具的 MCP 服务器，所以 Claude Code、Cursor 或任何 MCP 客户端都可以生成声音、为一句台词配音、搭建一个故事或一本有声书，并把文件保存到项目里。它还附带三个智能体技能，其中包括为整个游戏配音效。本地 HTTP API 以及兼容 OpenAI 的 /v1/audio/speech 和 /v1/audio/transcriptions 路由，让现有工具不用改动就能使用 Mirli。",
  },
  audiences: {
    title: "适合谁",
    body: "五个角度，每个都配有适合面向这类读者的报道的短片和截图。",
    caution:
      "出售用某个模型生成的内容之前，请先看它的许可证徽章。Stable Audio 3.0 系列模型采用 Stability AI Community 许可证，年收入低于 100 万美元时允许商用；另有几个语音模型不允许商用。",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "游戏开发者",
        body: "在自己的电脑上做出游戏需要的所有声音：脚步声、开关门、拾取物品、界面点击、循环环境音、菜单主题曲，还有用 Wren 这样的声音读出的角色台词。语音约 0.2 秒就能流式输出，可用于实时对白；带有游戏音效技能的智能体可以做出一整套音效并放进游戏项目，Mirli 博客上的 Godot 示例就是这样做的。",
        film: "短片：交给 Claude 就行",
        shots: "截图：智能体、音效",
      },
      video: {
        title: "YouTuber 和视频创作者",
        body: "视频要用的旁白、片头、背景音乐和音效，没有会用完的点数，也不用上传任何内容。可以用 Atlas 或 Otis 这样的预置声音来旁白，也可以把自己的声音克隆一次，以后每期视频都用它。每个模型都显示许可证徽章，发布之前就能看到它是否允许商用。",
        film: "短片：认识 Mirli",
        shots: "截图：Studio",
      },
      audiobooks: {
        title: "有声书和播客制作者",
        body: "把一份书稿变成一本完整的有声书：一位旁白，每个角色一个声音，读音只需修正一次，每一章下面垫上音乐和环境底噪，导出 M4B 或 MP3 之前先做 ACX 检查。播客和广播剧用的是同一个 Studio，另外还能导出播客订阅源。",
        film: "短片：从书稿到有声书",
        shots: "截图：有声书角色分配、ACX 检查、Listen",
      },
      musicians: {
        title: "音乐人和词曲作者",
        body: "根据歌词勾勒一首歌，换三种曲风试试，把喜欢的版本延长，再拆成分轨在 Studio 里重新编排。用 MIDI 键盘弹一段旋律，让模型用弦乐或铜管演奏出来。",
        film: "短片：写一首歌",
        shots: "截图：音乐",
      },
      developers: {
        title: "本地 AI 和智能体开发者",
        body: "{total} 个开放模型，一个应用，一套 API，全部通过原生 C++ 运行时运行，不需要 Python。一个带有 {tools} 个工具的 MCP 服务器，兼容 OpenAI 的语音路由，可在无界面机器上使用的 Docker，还有一份智能体自己就能照着做的安装指南。",
        film: "短片：交给 Claude 就行",
        shots: "截图：模型、智能体",
      },
    },
  },
  facts: {
    title: "资料表",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "价格", detail: "免费，没有订阅、点数或账号。" },
      licence: {
        term: "许可证",
        detail:
          "Mirli 本身采用 MIT 许可证。每个模型的权重都有自己的许可证，下载前会显示，你能如何使用输出内容由该许可证决定。",
      },
      makes: {
        term: "能生成",
        detail:
          "语音和克隆声音、带人声的歌曲、纯音乐、音效和循环环境音、声音转换、音轨分离、多轨混音和有声书。",
      },
      models: {
        term: "模型",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "目录中共有 {total} 个。其中 {verified} 个经过端到端验证并默认启用（Stable Audio 3.0 SFX、Stable Audio 3.0 Small Music、ACE-Step 1.5 Turbo、MiniMax Music 3）；另有 {optIn} 个可以手动开启，其中 45 个是文本转语音模型。",
      },
      voices: {
        term: "声音",
        detail: "Voice Lab 里有 8 个现成的预置声音，另有 50 多个模型内置声音，还可以用 1 到 5 段音频克隆。",
      },
      runsOn: {
        term: "运行环境",
        detail:
          "你自己的电脑，模型下载后即可离线使用。NVIDIA GPU 使用 CUDA，Apple 芯片使用 Metal。没有受支持的 GPU 时会在 CPU 上运行，一段音频要几分钟而不是几秒。",
      },
      runtime: {
        term: "运行时",
        /** `<link>` goes to the audio.cpp repository. */
        detail: "<link>audio.cpp</link>，一个原生 C++ 运行时。不需要安装 Python 或 CUDA 工具包。",
      },
      install: {
        term: "安装",
        detail:
          "Windows 10 和 11（x64），macOS（Apple 芯片和 Intel，已签名并公证），Linux x64 提供 AppImage 或 .deb，无界面服务器可用 Docker。",
      },
      agents: {
        term: "面向智能体",
        detail:
          "一个带有 {tools} 个工具的 MCP 服务器，三个智能体技能（包括为整个游戏配音效），一个本地 HTTP API，以及兼容 OpenAI 的语音和转写路由。",
      },
      data: {
        term: "数据",
        detail:
          "音频以 WAV 文件保存在 ~/.mirli 下，音频库是旁边的一个 SQLite 文件。不会向任何地方发送数据。",
      },
      formerly: {
        term: "曾用名",
        detail: "Soundbox。GitHub 仓库是 github.com/mirli-ai/soundbox。",
      },
      founder: { term: "创始人", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "生成一次要多久",
    body: "在 RTX 5080（16 GB）上使用 audio.cpp 0.9.2 实测。“热启动”指模型已经加载。GPU 越小越慢，只用 CPU 时，同样的片段要几分钟。",
    request: "请求",
    model: "模型",
    time: "耗时",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "5 秒音效", time: "热启动 1.3 秒，冷启动 11.8 秒" },
      instrumental: { what: "10 秒纯音乐", time: "8.0 秒" },
      song: { what: "15 秒带歌词的歌曲", time: "热启动 15 秒，首次加载 151 秒" },
      orchestral: { what: "15 秒管弦乐", time: "42 秒" },
      speech: { what: "流式朗读一句话时的第一段音频", time: "约 0.2 秒" },
    },
  },
  stills: {
    title: "截图和 GIF",
    body: "截取自运行中的应用。点击可查看原尺寸文件。",
    gifs: "GIF",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "深色主题下的 Mirli 首页：上方是通往 Studio、音乐和音效的快捷入口，下方是最近生成的声音",
        caption: "首页，有通往 Studio、音乐和音效的快捷入口。",
      },
      dashboardLight: {
        alt: "浅色主题下的 Mirli 首页：上方是通往 Studio、音乐和音效的快捷入口，下方是最近生成的声音",
        caption: "浅色主题下的首页。",
      },
      voiceLab: {
        alt: "Voice Lab：保存的声音以卡片和表格形式显示，有的从音频片段克隆，有的是模型内置，并标明每个声音的朗读次数",
        caption: "Voice Lab，预置声音、内置声音和克隆声音都保存在这里。",
      },
      voiceClone: {
        alt: "克隆声音：一个可以上传或录制同一位说话人最多五段音频的区域，一个片段计时器，以及填写声音名称、模型和备注的输入框",
        caption: "用同一位说话人的最多五段音频克隆声音。",
      },
      studio: {
        alt: "Mirli Studio：剧本分配给三个声音，下方的时间线上有五条轨道，分别是旁白、对白、背景音乐、环境音和音效",
        caption: "Studio，剧本分配给三个声音，下方是时间线。",
      },
      music: {
        alt: "Music 页面：包含模型、许可证、歌词开关、风格和速度的请求表单，旁边是七首生成的曲目，其中一首正在播放",
        caption: "音乐页面接受风格提示词或歌词。",
      },
      sfx: {
        alt: "SFX 页面：提示词编辑区旁边是十个音效，显示许可证徽章、模型和时长",
        caption: "音效页面。每个版本都保存着提示词、模型和种子。",
      },
      audiobookCast: {
        alt: "有声书编辑器：章节列表，标明了每段由谁朗读的章节段落，为旁白和每个角色指定声音和模型的 Cast 标签页，以及这一章的时间线",
        caption: "有声书编辑器，旁白和每个角色各有一个声音。",
      },
      audiobookAcx: {
        alt: "使用 ACX 预设的有声书导出对话框：每一章的 RMS、峰值、底噪和环境底噪，并标明通过或未通过",
        caption: "有声书导出前的 ACX 检查。",
      },
      listenPlayer: {
        alt: "全屏的 Listen 播放器：书的正文中正在朗读的段落被高亮，下方是播放控件",
        caption: "Listen，文字随朗读同步高亮。",
      },
      agents: {
        alt: "Agents 页面：当天的调用次数、可复制粘贴的连接命令，以及已连接过的 MCP 客户端",
        caption: "智能体页面列出每个连接过的 MCP 客户端及其调用内容。",
      },
      models: {
        alt: "Models 页面：Fast、Balanced、Quality 和 Max 四个模型包，每个都为音效、音乐和语音各指定一个模型，并标明大小",
        caption: "模型包会为音效、音乐和语音各安装一个模型。",
      },
      threeModels: {
        alt: "同样的提示词和种子分别由 Stable Audio 3.0 Small Music、MiniMax Music 3 和 ACE-Step 1.5 Turbo 生成，附 RTX 5080 上实测的生成耗时",
        caption: "同一提示词在三个音乐模型上的效果，附生成耗时。",
      },
    },
  },
  brand: {
    title: "标志、颜色和字体",
    body: "标志是一个用一笔画成的 M，起笔是一段声波，放在圆角方块上。根据背景选用合适的方块即可，请不要更改颜色或重新绘制。",
    png: "PNG，1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Dusk 方块", alt: "Mirli 标志，Dusk 方块" },
      paper: { label: "Paper 方块", alt: "Mirli 标志，Paper 方块" },
    },
    colours: "颜色",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "深色主题的背景：一种偏暖的深灰色，绝不是纯黑。",
      paper: "浅色主题的背景，也是深色主题下的文字颜色。",
      ink: "浅色背景上的文字、标志和按钮。",
      chalk: "深色主题下的标签和次要文字。",
      beak: "表示有声音正在发生的地方：播放头、正在运行的模型。只用于圆点或细线，绝不用于文字。",
    },
    type: "字体",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display> 是一款窄体海报字体，只用于标志、文字标志和页面标题；<inter>Inter</inter> 用于界面和所有需要长时间阅读的内容；<courier>Courier Prime</courier> 用于标签和每个声音下方的日志行。三款字体都以 SIL Open Font License 免费提供。",
  },
  links: {
    title: "链接",
    items: {
      download: "下载 Mirli",
      source: "GitHub 上的源代码",
      release: "GitHub 上的最新版本",
      docs: "文档",
      voices: "声音",
      music: "音乐示例",
      sfx: "音效示例",
      sfxLibrary: "免费音效库",
      studio: "Studio",
      audiobooks: "有声书",
      models: "模型与许可证",
      mcp: "MCP 服务器",
    },
  },
  contact: {
    title: "联系方式",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Mirli 的创始人是 Anthony Saviano。如需采访、咨询评测相关问题或获取其他格式的文件，请发邮件至 <mail>{email}</mail>。投资者和合作伙伴可以写信至 <invest>{investorEmail}</invest>。",
    /** While there is no press address yet. */
    issue:
      "如需采访、咨询评测相关问题或获取其他格式的文件，请<issue>在 GitHub 上提交 issue</issue>。",
  },
};

export default press;
