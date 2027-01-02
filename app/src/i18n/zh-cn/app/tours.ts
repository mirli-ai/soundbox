import type { toursText } from "../../en/app/tours";
import type { TranslationOf } from "../../messages";

const tours: TranslationOf<typeof toursText> = {
  whatsNew: "新功能",
  whatsNewCount: "新功能 · {count}",
  walkthroughs: "功能导览",
  isNew: "新",
  steps: { other: "{count} 步" },
  take: "开始导览",
  replay: "重新查看",
  dialogTitle: "Mirli {version} 的新功能",
  dialogHint: "用简短的导览介绍更新内容。以后也可以从侧边栏的“新功能”中查看。",
  changelog: "完整更新日志",
  offer: "新功能：{title}",
  offerHint: { other: "只需 {count} 步。以后也可以在“新功能”中找到。" },
  progress: "{{current}} / {{total}}",

  trash: {
    title: "撤销与回收站",
    summary: "删除时不再询问：可以在提示中点“撤销”，或从回收站恢复。",
    needs: "打开回收站即可开始此导览。",
    steps: {
      undo: {
        title: "用“撤销”代替“确定要删除吗？”",
        body: "删除音频、项目、声音、有声书或轨道时会立即生效，提示中的“撤销”会保留八秒。也可以按 Ctrl+Z。",
      },
      header: {
        title: "回收站",
        body: "你删除的音频、会话和有声书会在这里保留 30 天，之后永久删除。",
      },
      list: { title: "你删除的内容", body: "并显示每一项还能保留多久。" },
      actions: {
        title: "恢复或永久删除",
        body: "“恢复”会把它放回原处。“永久删除”是唯一无法撤销的操作。",
      },
    },
  },

  qualityCheck: {
    title: "每次渲染都会检查",
    summary: "找出无声、削波、含混不清或过响的渲染结果，并将语音与文稿核对。",
    needs: "打开作品库即可开始此导览。",
    steps: {
      checked: {
        title: "生成时即检查",
        body: "每次渲染在保存时都会检查是否无声、削波或电平过高。无声或削波的声音会换一个新种子重新生成一次。",
      },
      badge: {
        title: "红灯",
        body: "标记再次未通过检查的音频：无声、削波、含混不清或过响。将指针悬停在上面可查看检查结果。削波的音频可以用“修复”处理。",
      },
      quiet: {
        title: "警告不打扰",
        body: "电平偏高往往正是这个音频该有的效果，因此不做标记。咔嗒声较多的音频会有标记，旁边可以点“修复”。",
      },
      speech: {
        title: "语音与文稿核对",
        body: "安装转写模型（Qwen3-ASR）后，每句朗读的台词都会与你写的文字比对。含混不清的台词会重新生成一个版本。",
      },
    },
  },

  studioVideo: {
    title: "为视频配音效",
    summary: "在 Studio 中为视频添加声音并导出。",
    needs: "在 Studio 中打开一个故事并显示时间线，即可开始此导览。",
    steps: {
      add: {
        title: "把视频拖到这里",
        body: "画面会显示在轨道上方，视频的原声会放在单独的轨道上。最长 15 分钟，最大 2 GB。",
      },
      marker: {
        title: "标记一个时刻",
        body: "按 Shift+M 在播放头处添加标记，片段会吸附到标记上。“视频”面板中的“Find cuts”可以找出镜头切换处，供你添加标记。",
      },
      export: {
        title: "导出",
        body: "保存带有新声音的完整视频，或只保存你标出的区域。",
      },
    },
  },

  describeVoice: {
    title: "描述声音",
    summary: "用几句话制作声音，无需录音。",
    needs: "先下载声音设计模型（例如 VoxCPM2），即可开始此导览。",
    steps: {
      description: {
        title: "说说这是谁",
        body: "写下年龄、音色、语速和口音。写得越具体，结果越接近。",
      },
      line: {
        title: "给一句台词",
        body: "三个版本都会朗读这句话，方便比较。",
      },
      generate: {
        title: "留下最好的",
        body: "试听各个版本，选一个并命名。之后它和其他声音用法相同。",
      },
    },
  },

  manySounds: {
    title: "一次处理多个声音",
    summary: "批量处理，以及用于游戏的变体组。",
    needs: "先制作一两个声音，再打开作品库，即可开始此导览。",
    steps: {
      select: {
        title: "勾选需要的声音",
        body: "然后一起导出、一起修改，或放进变体组。",
      },
      batch: {
        title: "批量处理",
        body: "修复、裁剪、调整电平、转换格式或拆分，一次最多 500 个声音，也可以选择一个文件夹。原文件保持不变。",
      },
      sets: {
        title: "变体组",
        body: "变体组每次播放不同的脚步声。可导出到 Godot、Unity 或 Unreal。",
      },
    },
  },

  audiobookEditor: {
    title: "有声书编辑器",
    summary: "章节、每个角色的声音、渲染和导出。",
    needs: "新建或导入一本书，打开后导览就会开始。",
    steps: {
      chapters: { title: "章节", body: "按章节查看你的书。拖动可重新排序；把正文前或正文后内容标记出来，它们会留在书里但不会被朗读。" },
      paragraphs: { title: "段落", body: "每个段落单独配音。点击段落上的名字可更换朗读者，双击文字可编辑。" },
      voices: { title: "旁白和角色", body: "在这里选择旁白，并决定整本书用一个声音，还是每个角色各用一个声音。" },
      cast: { title: "每个角色一个声音", body: "从文本中识别说话人，再给每个人分配声音。在声音列表中输入名称或模型即可搜索。" },
      pronounce: { title: "把名字读对", body: "添加名字或生造词以及它的读法。这条规则会应用到书中每一处。" },
      render: { title: "渲染", body: "为整本书或某一章配音。开始前会显示预计用时，中途可以暂停。" },
      timeline: { title: "时间线", body: "逐个片段显示本章的音频。你添加的音乐、环境音和音效位于旁白下方各自的轨道上。" },
      export: { title: "导出", body: "对照 ACX 公布的音频指标检查各章，并导出 MP3、带章节标记的 M4B、FLAC 或 WAV。" },
    },
  },

  audiobookImport: {
    title: "开始一本书",
    summary: "导入书稿，或从自带的经典作品开始。",
    needs: "打开“有声书”页面即可开始此导览。",
    steps: {
      import: { title: "导入书稿", body: "支持 EPUB、PDF、Word、OpenDocument、RTF、FB2、纯文本、Markdown、网页或粘贴的文字。章节、书名、作者和封面会从文件中读取。" },
      overview: { title: "打开前先检查", body: "可以重命名、合并、拆分或重新排列各部分，并去掉版权页和目录。然后选择旁白和模型。" },
      classics: { title: "经典作品", body: "Mirli 自带 42 篇公版短篇小说、童话、中篇小说和诗歌。选一篇就会进入同样的检查步骤，诗歌会保留分行。" },
      filters: { title: "你的书架", body: "按状态、类型、体裁、时长和语言筛选，并按最近编辑的时间排序。" },
    },
  },

  audiobookBeds: {
    title: "章节里的音乐和音效",
    summary: "在旁白下方循环、淡入淡出并自动压低的背景声，还有推荐的声景。",
    needs: "新建或导入一本书，打开后导览就会开始。",
    steps: {
      beds: { title: "背景声", body: "为当前打开的章节配上音乐、环境音或音效。点击章节名称（而不是段落）即可查看它的背景声。" },
      bedsAdd: { title: "添加背景声", body: "从作品库选择，或用提示词生成。背景声会循环到与章节等长，带淡入淡出，并在旁白出现时自动压低。" },
      soundscape: { title: "推荐声景", body: "点击“推荐声景”后，Mirli 会阅读章节内容，为每个场景推荐一段背景声，并在文中提到声响的地方推荐音效。每一项都可以接受、编辑或拒绝。" },
      timeline: { title: "各自的轨道", body: "在章节时间线上，每段背景声都是旁白下方的一条轨道。" },
      export: { title: "零售样章", body: "ACX 样章不能包含音乐。导出对话框会提醒哪些地方可能不适合有背景声，也可以不导出背景声。" },
    },
  },

  audiobookAssistant: {
    title: "有声书编辑器中的助手",
    summary: "询问这本书的内容，或说出想改什么。在你接受之前，什么都不会执行。",
    needs: "先在“设置”中打开提示词助手，再打开一本书。",
    steps: {
      sideAssistant: { title: "助手", body: "提示词助手打开时，它在检查器旁边。" },
      input: { title: "提问或说出修改", body: "给角色分配声音、添加读音、为章节配音、导出章节。它使用的工具与智能体通过 MCP 获得的相同。" },
      overview: { title: "接受、拒绝、调整", body: "每个步骤显示为一行。读取操作会立即执行，其他操作都要等你接受。会生成音频的步骤有标记，删除操作显示为红色。" },
      undo: { title: "撤销", body: "能撤销的都会撤销，不能撤销的会告诉你。" },
    },
  },

  audiobookExport: {
    title: "导出和 ACX 检查",
    summary: "导出 MP3、M4B、FLAC 或 WAV，按 ACX 指标做母带处理，并逐章检查。",
    needs: "新建或导入一本书，打开后导览就会开始。",
    steps: {
      export: { title: "导出", body: "固定码率的 MP3、带章节标记和封面的 M4B、FLAC 或 WAV。可以导出为一个文件，也可以每章一个并按 ACX 命名。" },
      acxPreset: { title: "ACX 预设", body: "将每章处理为 44.1 kHz 单声道，RMS 约 -20 dB，峰值低于 -3 dB，首尾带环境音（room tone）。超过 120 分钟的章节会被拆分。" },
      acxCheck: { title: "ACX 检查", body: "逐章给出通过或未通过：RMS、峰值、底噪和环境音（room tone），未通过时会说明要改什么。" },
      extras: { title: "片头片尾、样章、字幕", body: "添加片头和片尾的署名朗读，截取零售样章，并生成 SRT 或 VTT 字幕和跟读文本。MP3、M4B 和 FLAC 需要 ffmpeg。" },
    },
  },

  calls: {
    title: "给圣诞老人打电话",
    summary: "与角色实时语音通话。在“工具”中可以找到。",
    needs: "从“工具”中打开“通话”即可开始此导览。",
    steps: {
      status: { title: "只需设置一次", body: "通话需要 Windows 和 NVIDIA GPU。第一次使用时，点击“设置通话”下载模型。" },
      characters: { title: "选择要打给谁", body: "圣诞老人是自带的。点击卡片上的电话图标即可呼叫。请戴上耳机，以免角色的声音又被麦克风收进去。" },
      new: { title: "创建你自己的角色", body: "写下这个角色是谁，再从你的声音中选一个。" },
    },
  },

  listenShelf: {
    title: "收听",
    summary: "书架上的有声书，可以搜索和筛选。",
    needs: "打开“收听”即可开始此导览。",
    steps: {
      tabs: { title: "制作、收听、探索", body: "“制作”是编辑器，“收听”播放你已配音的内容，“探索”帮你找到接下来听什么。" },
      filters: { title: "筛选", body: "体裁、标签、语言和时长。" },
      shelves: { title: "书架", body: "继续收听、最近听完、全部书籍，以及每个体裁和系列各一排。打开一本书可进入它的页面。" },
      mini: { title: "迷你播放器", body: "浏览时一直显示。可以后退 15 秒或前进 30 秒、设置睡眠定时，或打开完整播放器。" },
    },
  },

  listenPlayer: {
    title: "有声书播放器",
    summary: "跟读文本、速度、睡眠定时和书签。",
    needs: "先为一本书的某一章配音，再在“收听”中打开它。",
    steps: {
      listen: { title: "收听", body: "打开带文本的完整播放器。正在朗读的段落和词语会高亮显示；点按某个段落可从那里开始播放。" },
      preview: { title: "试听", body: "播放这本书的零售样章。" },
      toc: { title: "目录", body: "可以从任何已配音的章节开始。标记显示你上次停在哪里。" },
      bookmarks: { title: "书签和笔记", body: "你在收听时添加的书签，每个都可以附上笔记。" },
      overview: { title: "在播放器中", body: "0.25x 到 4x 的变速不变调、睡眠定时、带笔记的书签和媒体键。下次会从你离开的地方继续。" },
    },
  },

  listenExplore: {
    title: "探索",
    summary: "在你的书和经典作品中找到接下来听什么。",
    needs: "打开“探索”即可开始此导览。",
    steps: {
      header: { title: "探索", body: "你的书和还没有添加的经典作品，都在一处。" },
      top: { title: "精选", body: "先从这几本开始。点击封面查看详情。" },
      add: { title: "添加到作品库", body: "不离开页面就能把经典作品添加到你的书中。通知上有“打开”和“撤销”。" },
      collections: { title: "合集", body: "短篇、诗歌、童话、系列等，根据你已有的内容整理。" },
    },
  },
};

export default tours;
