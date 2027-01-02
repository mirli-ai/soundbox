import type { consoleText } from "../../en/app/console";
import type { TranslationOf } from "../../messages";

const consoleDesk: TranslationOf<typeof consoleText> = {
  title: "控制台",
  meter: "进度：{percent}%",
  tagline: "控制台 · Mk I · 文本转音效机架",

  lamps: {
    power: "电源",
    ready: "就绪",
    busy: "忙碌",
    error: "错误",
  },

  phases: {
    queued: "排队中",
    installing: "安装中",
    loading: "加载中",
    downloading: "下载中",
    generating: "渲染中",
    encoding: "编码中",
    done: "完成",
    busy: "忙碌",
    error: "错误",
    ready: "就绪",
    starting: "启动中",
  },

  session: "会话 {id}",
  newSession: "新会话",
  switchToChat: "切换到对话视图",
  chatHint: "对话视图（同一会话）",

  model: {
    title: "模型",
    mono: "单声道",
    stereo: "立体声",
    scanning: "扫描中…",
    none: "没有可用的模型",
    tooltip: "{name} · {status} · 最长 {seconds} 秒 · {licence}",
    statuses: {
      not_installed: "未安装",
      needs_runtime: "缺少运行时",
      installed: "已安装",
      downloading: "正在下载",
      loaded: "已加载",
      incomplete: "不完整",
      error: "错误",
    },
    install: "在“模型”中安装 →",
  },

  program: {
    title: "提示词",
    hint: "材质 · 动作 · 空间",
    enhance: "优化",
    enhancing: "优化中…",
    undo: "撤销",
    placeholder: "沉重的木箱砸在水泥地上，近距离收音，房间无混响",
    prompt: "提示词",
    reject: "排除",
    rejectHint: "负面提示词：要避开的内容",
    rejectUnsupported: "此模型不支持负面提示词",
    negativePlaceholder: "混响、音乐、人声",
    notWired: "此模型未接入",
    negativePrompt: "负面提示词",
  },

  transport: {
    title: "走带",
    gen: "生成",
    generate: "生成",
    queueAnother: "将另一个生成任务加入队列",
    stop: "停止",
    stopLabel: "停止正在运行的任务",
    estimate: "预计",
    takes: "变体数",
    out: "输出",
    queuePosition: "队列中第 {position} 位",
  },

  parameters: {
    title: "参数",
    hint: "{model} · 双击控件可重置",
    length: "时长",
    takes: "变体数",
    steps: "步数",
    guidance: "引导强度",
    seed: "种子",
    random: "随机",
    roll: "随机生成新种子",
    rollHint: "随机生成新种子并锁定",
    lock: "锁定",
    lockHint: "锁定：每次都使用相同的种子。未锁定：每次生成使用新的种子。",
  },

  controls: {
    drag: "拖动",
    dragReset: "拖动 · 双击重置",
    turn: "上下拖动 · 按住 Shift 微调",
    turnReset: "上下拖动 · 按住 Shift 微调 · 双击重置",
  },

  patches: {
    title: "预设存储",
    store: "存入",
    storeHint: "先按下此按钮，再按一个槽位，用当前面板设置覆盖它",
    clear: "清除",
    clearHint: "先按下此按钮，再按一个槽位将其清空",
    pressToOverwrite: "按下即可覆盖",
    pressToClear: "按下即可清除",
    pressToRecall: "按下即可调出",
    emptyHint: "空槽位：按下即可存入当前面板设置",
    empty: "空",
    unnamed: "未命名",
    about:
      "每个槽位保存所有控件的设置，包括提示词。空槽位：按下即可存入。已有内容的槽位：按下即可调出；要覆盖或清空，先按“存入”或“清除”。仅保存在此浏览器中。",
  },

  monitor: {
    title: "监听",
    sounds: { other: "{count} 个声音" },
    none: "空",
    empty: "输出会显示在这里。你渲染的所有内容也会保存在作品库中。",
    lostContact: "与任务流的连接已断开：{error}",
    recall: "调回面板",
    recallLabel: "将这些设置调回面板",
    failed: "任务失败。",
    cancelled: "已取消",
  },

  summary: {
    seed: "种子 {seed}",
    steps: "{steps} 步",
    without: "排除“{prompt}”",
  },

  instruments: {
    drums: "鼓",
    vocals: "人声",
    bass: "贝斯",
    guitar: "吉他",
    keys: "键盘",
    other: "其他",
  },
};

export default consoleDesk;
