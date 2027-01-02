import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "播放位置",
    positionValue: "{time} / {duration}",
    play: "播放 {title}",
    pause: "暂停 {title}",
    nowPlaying: "正在播放",
    closePlayer: "关闭播放器",
    previous: "上一首",
    next: "下一首",
  },
  rail: {
    label: "本页内容",
  },
  shelf: {
    back: "向左滚动",
    forward: "向右滚动",
    backNamed: "向左滚动 {title}",
    forwardNamed: "向右滚动 {title}",
  },
  voices: {
    search: "搜索声音",
    filters: "筛选",
    count: "{shown} / {total} 个声音",
    none: "没有匹配的声音",
    clear: "清除筛选",
  },
  samples: {
    placeholder: "占位",
    placeholderLog: "占位",
    placeholderNote: "并非模型生成。",
    otherModel: "在另一个模型上试听 {title}",
    copyPrompt: "复制提示词",
    download: "下载 {title}",
    filter: "筛选 {count} 个示例",
    filterLabel: "筛选示例",
    byModel: "按模型",
    allModels: "所有模型",
    comparedOne:
      "这里有一条提示词在多个模型上生成过。在提示词下方切换，就能听到同样的文字在另一个模型上的效果。",
    comparedMany:
      "这里有 {count} 条提示词在多个模型上生成过。在提示词下方切换，就能听到同样的文字在另一个模型上的效果。",
    showMore: "再显示 {count} 个",
    none: "这个合集里没有符合条件的示例。页面上的每条提示词都只是一个起点，改一个词，生成你真正需要的那个声音。",
  },
};

export default tracks;
