import type { timelineText } from "../../en/app/timeline";
import type { TranslationOf } from "../../messages";

const timeline: TranslationOf<typeof timelineText> = {
  track: {
    unnamed: "轨道 {n}",
    empty: "空",
    rename: "重命名此轨道",
    mute: "将轨道 {n} 静音",
    unmute: "取消轨道 {n} 的静音",
    solo: "独奏轨道 {n}",
    unsolo: "取消轨道 {n} 的独奏",
    volume: "轨道 {n} 的音量",
    actions: "轨道 {n} 的操作",
    remove: "移除轨道 {n}",
    add: "添加轨道",
    removed: { other: "已移除“{name}”及其 {count} 个片段" },
    audioStays: "音频仍保留在作品库中。",
    undoOthersFirst: "请先撤销在它之后的编辑（Ctrl+Z）。",
  },

  rack: {
    title: "效果器",
    devicesOn: "“{track}”上的效果器",
    addTo: "为“{track}”添加效果器",
    add: "添加效果器",
    nothingOn: "“{track}”上还没有效果器。播放时间线时可以听到效果，导出时也会包含。",
    enable: "启用{device}",
    bypass: "旁通{device}",
    earlier: "在效果链中前移{device}",
    later: "在效果链中后移{device}",
    remove: "移除{device}",
    control: "{device} {control}",
    saveFailed: "无法保存效果器",
  },

  devices: {
    compressor: {
      name: "压缩器",
      blurb: "让忽轻忽响、从耳语到喊叫的录音变得均匀。",
      threshold: "阈值",
      ratio: "压缩比",
      attack: "起音",
      release: "释放",
    },
    eq: {
      name: "均衡器",
      blurb: "三个频段：充实低频，减少浑浊，让高频更通透。",
      low: "低频",
      mid: "中频",
      high: "高频",
      lowFrequency: "低中分频",
      highFrequency: "中高分频",
    },
    reverb: {
      name: "混响",
      blurb: "让台词像在真实房间里说出，而不是干巴巴的。",
      decay: "衰减",
      preDelay: "预延迟",
      wet: "混合",
    },
    delay: {
      name: "延迟",
      blurb: "不断反馈的重复声。轻松得到纵深感，对准节拍还能得到节奏。",
      delayTime: "时间",
      feedback: "反馈",
      wet: "混合",
    },
    distortion: {
      name: "失真",
      blurb: "增加粗糙感，从温暖的轻微失真到快坏掉的收音机。",
      distortion: "驱动",
      wet: "混合",
    },
    gate: {
      name: "噪声门",
      blurb: "在乐句或语句之间关闭轨道，避免环境音（room tone）不断累积。",
      threshold: "阈值",
      smoothing: "平滑",
    },
    limiter: {
      name: "限制器",
      blurb: "任何声音都不会越过的上限。要放在效果链的最后，否则只是摆设。",
      threshold: "上限",
    },
    autotune: {
      name: "自动修音",
      blurb: "把演唱的音高拉到最近的音上。修正速度越快，越接近那种经典的电音效果。",
      tuneKey: "调性",
      scale: "音阶",
      retune: "修正速度",
      amount: "强度",
    },
  },
  scales: {
    chromatic: "半音阶",
    major: "大调",
    minor: "小调",
  },
};

export default timeline;
