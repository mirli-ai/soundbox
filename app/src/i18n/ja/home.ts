import type { Messages } from "../en";

const home: Messages["home"] = {
  seo: {
    title:
      "Mirli: ローカルで動く無料の ElevenLabs・Suno 代替。AI で効果音、音楽、音声を生成",
    description:
      "自分の GPU で動く、ElevenLabs と Suno の無料オープンソース代替です。AI 効果音、歌詞付きの音楽、音声合成、ボイスクローンに対応。アカウントもクレジットも不要でオフラインでも使え、Claude Code や Cursor 向けの MCP サーバーも備えています。",
  },
  hero: {
    title: "AIで音楽・効果音・音声を作成",
    lede: "ブラウザでオープンモデルを実行。アカウントもクレジットも不要です。",
    tryWeb: "ブラウザで試す",
    desktop: "デスクトップ版を入手",
    stars: { other: "GitHub スター {count}" },
    platforms: "Windows, macOS, Linux",
  },
  makes: {
    /** Screen-reader heading for the section; the visible text is `line`. */
    title: "AI で効果音、音楽、音声を",
    line: "AI の効果音、音楽、音声を、あなた自身のコンピューターで。",
    /** The first three link to their pages; the rest are plain facts. */
    chips: {
      sfx: "効果音",
      music: "音楽",
      voices: "音声",
      audiobooks: "オーディオブック",
      gpu: "手元の GPU で動作",
      offline: "オフラインで動作",
      openSource: "オープンソース",
    },
  },
  studio: {
    eyebrow: "スタジオ",
    title: "すべてを 1 本のタイムラインで",
    body: "効果音、音楽、セリフをマルチトラックのタイムラインに並べ、エフェクトをかけて 1 つのファイルにミックスダウンできます。",
    cta: "スタジオを見る",
  },
  agents: {
    eyebrow: "エージェント向け",
    title: "音づくりはコーディングエージェントに",
    body: "Mirli は MCP サーバーを内蔵しているので、Claude Code、Cursor などの MCP クライアントが音声を生成し、ファイルをそのままプロジェクトに置けます。アプリを起動してから、次を実行してください:",
    connect: "エージェントを接続する",
    reference: "API と MCP のリファレンス",
    skills: "作業をまるごと任せることもできます。Mirli には Claude Code 用のエージェントスキルが 3 つ付属しているので、「ゲームにサウンドを入れて」のような一文で、必要なサウンドの一覧ができ、それぞれが生成されて組み込まれます。あなたは結果を確認するだけです。<watch>Claude Code が Godot のゲームでそれを行う様子を見る</watch>。",
  },
  compare: {
    eyebrow: "比較",
    title: "Mirli とクラウドサービス",
    body: "オープンモデルは、安定した品質の代わりに自分で持てる自由を得る選択です。",
    hosted: "クラウド (ElevenLabs、Suno など)",
    rows: {
      runsOn: ["動作環境", "サービス側の GPU", "あなたのマシン"],
      cost: ["費用", "サブスクリプションかクレジット", "電気代だけ"],
      models: ["モデル", "非公開、調整済み、品質が安定", "オープンウェイト。品質はモデル次第"],
      rights: [
        "生成物の権利",
        "サービスの利用規約",
        "生成したモデルのライセンス (事前に表示)",
      ],
      offline: ["オフライン", "不可", "可能 (ウェイトのダウンロード後)"],
      source: ["ソース", "非公開", "MIT"],
    },
    note: "クラウドサービスはそれぞれ異なり、規約も変わるため、ここでは一般的な比較にとどめています。セットアップなしで調整済みの声を 1 つ使いたいだけなら、クラウドサービスのほうが向いています。",
  },
  faq: {
    eyebrow: "FAQ",
    title: "よくある質問",
    more: "詳しくは<docs>ドキュメント</docs>と<models>モデルのページ</models>をご覧ください。",
    items: {
      free: {
        question: "本当に無料ですか?",
        answer:
          "アプリは MIT ライセンスです。アカウントもクレジットの残量もありません。ただしモデルのウェイトは別物で、それぞれに独自のライセンスがあり、商用利用を禁じているものもいくつかあります。ライセンスはダウンロード前に表示されます。",
      },
      gpu: {
        question: "GPU は必要ですか?",
        answer:
          "検証済みのモデルなら数 GB の VRAM で足ります。MiniMax Music 3 は約 10 GB 必要です。専用 GPU がなくても動きますが遅く、GPU なら数秒のクリップが CPU では数分かかります。",
      },
      offline: {
        question: "オフラインで使えますか?",
        answer:
          "はい、ウェイトをダウンロードしたあとは使えます。生成はあなたのマシン上で行われ、何もアップロードされません。アプリが自分から行う通信は 1 日 1 回の新バージョン確認だけで、送るのはバージョンとプラットフォームのみです。この確認は Settings でオフにできます。",
      },
      commercial: {
        question: "生成したものを商用プロジェクトで使えますか?",
        answer:
          "それを決めるのはアプリではなく、その音を作ったモデルのライセンスです。Models ページではダウンロード前に各ライセンスを表示し、ライセンスを確認できなかったモデルは非商用として扱います。これは法的助言ではありません。公開する前にライセンスを読んでください。",
      },
      mac: {
        question: "Mac で動きますか?",
        answer:
          "Apple シリコンと Intel Mac 向け、そして Windows 10 / 11 向けのインストーラーがあります。Linux 向けにも AppImage と .deb のインストーラーがあります。",
      },
      models: {
        question: "どのモデルが動きますか?",
        answer:
          "最初から有効になっている 4 つは、エンドツーエンドで検証済みです: Stable Audio 3.0 SFX、Stable Audio 3.0 Small Music、ACE-Step 1.5 Turbo、MiniMax Music 3。ほかにも 63 のモデルを Models ページから有効にでき、どれもダウンロード前にライセンスが表示されます。",
      },
      renamed: {
        question: "以前は Soundbox という名前でしたか?",
        answer:
          "はい。Mirli は旧 Soundbox で、名前が変わっただけの同じアプリです。既存のインストール、設定、ライブラリはそのまま使えます。soundbox コマンド、soundbox.* の MCP ツール、GitHub リポジトリは当面、旧名のままです。",
      },
    },
  },
  download: {
    eyebrow: "ダウンロード",
    title: "Mirli をダウンロード",
    body: "Windows と macOS は、それぞれインストーラー 1 つで入ります。モデルは初めて選んだときにアプリ内でダウンロードされます。ビルドにはまだ署名がないため、初回起動時に確認を求められます。",
    agentLabel: "エージェントにインストールしてもらうこともできます",
    agentPrompt: "次の手順に従って、このマシンに Mirli をインストールし、動作を確認してください:",
    readme: "README を読む",
    guide: "インストールガイド",
  },
  cloud: {
    eyebrow: "Mirli Cloud · 近日公開",
    title: "グラフィックボードがないなら Mirli Cloud",
    body: "モデルをこちらで動かします。ブラウザや Mirli アプリから効果音、音楽、音声を作り、作った分だけお支払いいただく仕組みです。ウェイトリストに登録いただくと、公開時に一度だけメールでお知らせします。",
    cta: "ウェイトリストに登録",
  },
  footer: {
    licenceLead: "Mirli は MIT ライセンスです。モデルのウェイトは違います。",
    licence:
      "各モデルには独自のライセンスがあり、商用利用を禁じているものもあります。Mirli はあなたの指示で Hugging Face からウェイトをダウンロードするだけで、再配布はしません。生成した音で何ができるかは、それを作ったモデルのライセンスで決まります。",
    label: "フッター",
    elsewhere: "関連リンク",
    waitlist: "Mirli Cloud ウェイトリスト",
    models: "モデルとライセンス",
    api: "API と MCP",
    press: "プレスキット",
    investors: "投資家の方へ",
    privacy: "プライバシー",
    install: "インストール",
    guides: "ガイド",
    elevenlabs: "ElevenLabs の代替",
    suno: "Suno の代替",
    sfx: "効果音ジェネレーター",
    gameAudio: "ゲームオーディオ",
    games: "ゲーム用の無料オーディオ",
    voiceovers: "音声合成とクローン",
    languages: "言語",
  },
};

export default home;
