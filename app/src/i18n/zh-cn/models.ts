import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "开放权重音频模型：规格与许可证 | Mirli",
    description:
      "{total} 个开放权重音频模型，可用于音效、音乐、语音和音轨分离，通过 audio.cpp 在本地运行，无需 Python。每个模型都附有许可证调查结果和来源。",
  },
  title: "Mirli 能运行的每一个模型",
  lede: "Mirli 不训练模型。它通过 audio.cpp 在你自己的电脑上运行 {total} 个由他人制作的开放权重模型（音效、音乐、语音和音轨分离）。本页记录了逐一阅读每个模型许可证的结果，并链接到查阅过的每个来源。",
  stats: {
    total: "目录中的模型",
    listed: "默认启用，其余需手动开启",
    nonCommercial: "仅限非商用：不能出售它们生成的内容",
    unconfirmed: "许可证尚未确认",
  },
  install: "安装 Mirli",
  whatIs: "Mirli 是什么",
  footer:
    "类别：{categories}。每个条目都链接到模型自己的仓库和许可证。在依赖这里的摘要之前，请先核对这些一手来源。",
  categories: {
    sfx: {
      label: "音效",
      blurb: "用文本生成拟音、撞击声、环境音，这正是 Mirli 最初的用途。",
    },
    music: {
      label: "音乐",
      blurb:
        "用文本生成音乐，部分支持歌词输入，部分能延长或重新生成你已有的片段。",
    },
    voice: {
      label: "语音",
      blurb:
        "文本转语音和声音转换。这里的许可证是整个目录中限制最多的，同意问题也最突出。",
    },
    utility: {
      label: "工具",
      blurb: "不是生成器。它们把你已有的音频拆分成多个分轨。",
    },
  },
  status: {
    optIn: {
      label: "需手动开启",
      title: "已收录，但默认隐藏，需要在 Settings 里开启。",
    },
    verified: {
      label: "已在此运行",
      title:
        "我们有人通过 Mirli 端到端运行过这个模型。这不代表对质量或许可证的任何保证。",
    },
    untested: {
      label: "未在此测试",
      title: "根据模型卡片和加载器收录，但从未在这里端到端运行过。",
    },
  },
  licence: {
    yes: { label: "允许商用", short: "可商用" },
    conditional: { label: "商用：有附加条件", short: "有条件" },
    no: { label: "仅限非商用", short: "非商用" },
    unknown: { label: "条款未确认", short: "未确认" },
  },
  engine: {
    title: "这里的每个模型都通过 audio.cpp 运行",
    about:
      "<repo>audio.cpp</repo> 是一个基于 ggml 的 C++ 推理引擎，相当于音频领域的 llama.cpp，支持 CUDA、HIP/ROCm、Metal、Vulkan 和 CPU 后端。它采用 Apache-2.0 许可证，是 Mirli 所依赖的一个独立项目。",
    noPython:
      "这带来的实际结果，正是这份列表如此之长的原因：<strong>推理过程中完全没有 Python</strong>。不用为每个模型锁定 torch 版本，不用为每个模型建虚拟环境，也不用找和显卡驱动匹配的 CUDA wheel。一个原生程序，每个模型一个量化后的 GGUF 文件，新增模型只是加一条目录条目，而不是一棵新的依赖树。正因如此，这么长的列表才维护得下来。",
    github: "GitHub 上的 audio.cpp",
    gguf: "Hugging Face 上的 GGUF 转换版本",
    howMirli: "Mirli 如何驱动它",
  },
  licenceNote:
    "这些页面上的许可证信息是对所链接源文件的摘要，最后核对于 {date}。它们不构成法律建议，Mirli 也与任何模型的作者没有关联：权重是用用户自己的账号、按用户自己同意的条款从 Hugging Face 下载的。公司和模型名称仅用于标明作品归属，归其所有者所有。以所链接的许可证原文为准；任何内容发布之前，都应逐个模型对照原文核实商用权限。",
  taglines: {
    "stable-audio-3-sfx":
      "默认的音效模型：44.1kHz 立体声，8 步，约 2.5 GB 显存。",
    "stable-audio-3-small-music":
      "加载器和资源占用与 SFX 模型相同，只是针对音乐做了微调。",
    "ace-step":
      "能生成演唱人声。经过蒸馏，少量步数即可采样，也是列表中唯一能延长、翻唱和局部重绘的模型。",
    "minimax-music3":
      "支持歌词输入，约 10 GB 显存，也是唯一一个需要加载五个组件包的条目。",
    "ace-step-base":
      "turbo 版本蒸馏自这个模型。更慢，需要更高的引导强度，质量上限也更高。",
    "ace-step-xl-turbo": "ACE-Step 1.5 的 XL 尺寸，生成一次仍然只要 8 步。",
    "stable-audio-3-medium":
      "Small 系列的 2B 兄弟模型：显存翻倍，加载器和许可证相同。",
    heartmula: "Apache-2.0 音乐生成模型，尚未在这里运行过。",
    "minimax-h3":
      "约 36 GB 显存，许可证明确排除了美国、欧盟、英国和韩国。",
    "htdemucs-sep": "四个分轨：人声、鼓、贝斯、其他。代码为 MIT，权重仅限研究用途。",
    "bs-roformer-sep":
      "参考代码为 MIT。上游没有任何地方声明检查点的许可证。",
    "mel-band-roformer-sep":
      "专做人声分离的兄弟模型。作者标注为 MIT，但只出现在仓库元数据里。",
    vibevoice: "MIT 许可证，最长可生成十分钟语音。",
    kokoro: "54 种内置声音，下载 190 MB，Apache-2.0。不支持声音克隆。",
    chatterbox: "纯 MIT，没有收入上限，也没有访问限制。",
    "fish-audio": "仅限研究和非商用。商用需要签订书面协议。",
    "index-tts2":
      "Hugging Face 仓库没有声明许可证。请假定适用 bilibili 的协议。",
    "index-tts2-5": "月活用户低于 1 亿或收入低于 10 亿元人民币时可以商用。",
    "higgs-audio-tts":
      "默认非商用，但有一项例外：创作者注明出处即可变现。",
    vevo2: "代码为 MIT，权重为 CC-BY-NC-ND。你运行的是权重，所以属于非商用。",
    "neutts-2e":
      "两个来源给出了两种不同的许可证。本页按更严格的那个处理：500 万美元收入上限。",
    "supertonic-3": "约 800 MB 显存，采用 Open RAIL-M 许可证，附带使用限制。",
    dramabox: "约 21 GB 显存，1000 万美元收入上限，且输出不能用于训练。",
    omnivoice: "代码为 Apache-2.0，权重为 CC-BY-NC。仅限非商用。",
    "seed-vc": "这里唯一的 copyleft 条目：代码和权重都是 GPL-3.0。",
    rvc: "代码和权重都是 MIT。随附的组件未单独核查。",
    "miocodec-vc": "约 700 MB 显存。MIT。它在上游其实是一个编解码器。",
    "confucius4-tts": "Apache-2.0，支持 14 种语言和声音克隆，没有同意条款。",
    "inflect-micro-v2": "936 万参数，约 400 MB，一个固定的合成声音。Apache-2.0。",
    voxcpm2: "权重和代码都是 Apache-2.0，模型卡片上写明可以商用。",
    "moss-tts-local": "OpenMOSS 双模型中的 4B 版本。Apache-2.0，约 8.6 GB 显存。",
    "moss-tts-nano": "1 亿参数，约 600 MB 显存，和 4B 兄弟模型一样是 Apache-2.0。",
    miotts: "基于 Apache-2.0 基座的 Apache-2.0 模型，没有继承任何限制。",
    "irodori-tts-500m-v3": "小巧版 Irodori：MIT，约 1.5 GB 显存。",
    "irodori-tts-600m-v3-voicedesign":
      "用文字描述声音，无需音频片段。MIT，带水印。",
    "irodori-tts-v4-small": "这里收录的最新 Irodori。它的模型卡片指向一个更新的版本。",
    "dots-tts-soar": "Apache-2.0，无访问限制，是这里三个 dots.tts 变体之一。",
    "dots-tts-mf": "Apache-2.0，许可证原文链接在模型卡片上。",
    "dots-tts-edit": "它的兄弟模型都是 Apache-2.0。这个声明为“other”，却没写明是什么。",
    "qwen3-tts-0-6b-base": "小号 Qwen3 TTS。Apache-2.0，无访问限制，约 2.5 GB。",
    "qwen3-tts-1-7b-base": "较大的 Qwen3 TTS 基础模型。Apache-2.0，无访问限制，约 3.3 GB。",
    "qwen3-tts-1-7b-customvoice":
      "用参考音频克隆声音。Apache-2.0，没有同意条款。",
    "qwen3-tts-1-7b-voicedesign": "用文字描述声音，不支持克隆。Apache-2.0，无访问限制。",
    "pocket-tts":
      "26 个有名字的说话人，权重为 CC-BY-4.0，每个声音另有单独的许可证。",
    "pocket-tts-german": "德语包。权重许可证相同，每个声音同样另有许可。",
    "pocket-tts-italian": "意大利语包。权重许可证相同，每个声音同样另有许可。",
    "pocket-tts-portuguese":
      "葡萄牙语包。权重许可证相同，每个声音同样另有许可。",
    "pocket-tts-spanish": "西班牙语包。权重许可证相同，每个声音同样另有许可。",
  },
};

export default models;
