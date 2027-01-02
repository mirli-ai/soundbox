import type { Messages } from "../en";

const tracks: Messages["tracks"] = {
  player: {
    position: "再生位置",
    positionValue: "{time} / {duration}",
    play: "{title} を再生",
    pause: "{title} を一時停止",
    nowPlaying: "再生中",
    closePlayer: "プレーヤーを閉じる",
    previous: "前へ",
    next: "次へ",
  },
  rail: {
    label: "このページの内容",
  },
  shelf: {
    back: "前にスクロール",
    forward: "次にスクロール",
    backNamed: "{title} を前にスクロール",
    forwardNamed: "{title} を次にスクロール",
  },
  voices: {
    search: "声を検索",
    filters: "絞り込み",
    count: "{total} 件中 {shown} 件の声",
    none: "一致する声がありません",
    clear: "絞り込みを解除",
  },
  samples: {
    placeholder: "仮の音源",
    placeholderLog: "仮の音源",
    placeholderNote: "モデルで生成したものではありません。",
    otherModel: "{title} を別のモデルで聴く",
    copyPrompt: "プロンプトをコピー",
    download: "{title} をダウンロード",
    filter: "サンプルを絞り込む (全 {count} 本)",
    filterLabel: "サンプルを絞り込む",
    byModel: "モデル別",
    allModels: "すべてのモデル",
    comparedOne:
      "ここにはプロンプトが 1 つ、複数のモデルで生成されています。プロンプトの下で切り替えると、同じ言葉を別のモデルで聴けます。",
    comparedMany:
      "ここには複数のモデルで生成したプロンプトがあります (全 {count} 件)。プロンプトの下で切り替えると、同じ言葉を別のモデルで聴けます。",
    showMore: "さらに {count} 件表示",
    none: "このコレクションに一致するサンプルはありません。このページのプロンプトはどれも出発点です。言葉を変えて、本当に必要な音を生成してください。",
  },
};

export default tracks;
