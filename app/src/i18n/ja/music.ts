import type { Messages } from "../en";

const music: Messages["music"] = {
  seo: {
    title: "無料の AI 作曲ツール: 歌もインストも | Mirli",
    description:
      "テキストのプロンプトから、インスト曲や歌詞付きの曲を作れます。Mirli は無料のオープンソース AI 作曲ツールです。カントリーやレゲトンから K-POP、ドリフトフォンクまで、フルサイズの {count} 曲を、それぞれを生んだプロンプトと一緒に試聴できます。",
    breadcrumb: "音楽",
  },
  rail: {
    music: "音楽",
    genres: "ジャンル",
    links: {
      overview: "概要",
      library: "ライブラリ",
      craft: "プロンプトの書き方",
    },
    cta: {
      title: "自分で作る",
      body: "ここにあるプロンプトはどれも、コピーして書き換え、生成し直せます。",
      action: "ジェネレーターを開く",
    },
  },
  player: {
    play: "{title} を再生",
    pause: "{title} を一時停止",
    copyCurrent: "この曲のプロンプトをコピー",
  },
  hero: {
    eyebrow: "無料 · オープンソース · 手元のマシンで動作",
    title: "無料の AI 作曲ツール",
    lede:
      "曲のイメージを言葉にすると、インスト曲か、あなたの歌詞を歌うフルコーラスの曲ができあがります。どの例にも、それを作ったプロンプトが付いています。",
    generate: "自分で生成する",
    browse: "ライブラリを見る",
  },
  listen: {
    title: "試聴",
    all: { other: "全 {count} 曲" },
    madeWith: "{models} で制作しました。",
  },
  genres: {
    title: "ジャンルから探す",
  },
  how: {
    title: "使い方",
    more: "プロンプトの書き方",
    steps: {
      describe: {
        label: "言葉で説明する",
        body: "ジャンル、楽器、テンポ、ムードをふだんの言葉で書きます。",
      },
      lyrics: {
        label: "歌詞を加える",
        body: "任意です。ヴァースとコーラスにタグを付けると、モデルが歌います。",
      },
      render: {
        label: "生成する",
        body: "自分のマシンで、無料で。アカウントも 1 曲ごとの料金もいりません。",
      },
    },
  },
  faq: {
    title: "よくある質問",
    items: {
      free: {
        question: "本当に無料ですか?",
        answer:
          "はい。Mirli は MIT ライセンスで、音楽モデルは自分のマシンで動くため、アカウントもサブスクリプションもクレジット制もありません。",
      },
      commercial: {
        question: "音楽を商用利用できますか?",
        answer:
          "生成したモデルによって異なります。どの曲にもモデル名を記載しています。ACE-Step 1.5 は MIT ライセンスで、売上の上限はありません。Stable Audio 3.0 Small Music は年間売上 100 万ドル未満なら無料で商用利用できます。",
      },
      vocals: {
        question: "自分の歌詞を歌わせられますか?",
        answer:
          "はい。ACE-Step 1.5 と MiniMax-Music3 は歌詞を受け取って歌います。ここにある曲は英語、スペイン語、ポルトガル語、韓国語で歌われています。",
      },
      hardware: {
        question: "どんなハードウェアが必要ですか?",
        answer:
          "Stable Audio 3.0 Small Music はビデオメモリが約 2.4 GB、ACE-Step 1.5 Turbo は約 7.1 GB 必要です。XL モデルには約 14 GB 必要です。どのモデルも CPU で動かせますが、そのぶん遅くなります。",
      },
    },
  },
  closing: {
    body: "次の 1 曲は、ご自身で作ってみてください。",
    download: "Mirli をダウンロード",
  },
};

export default music;
