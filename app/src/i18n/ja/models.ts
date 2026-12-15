import type { Messages } from "../en";

const models: Messages["models"] = {
  seo: {
    title: "オープンウェイトの音声生成モデル: 仕様とライセンス | Mirli",
    description:
      "効果音、音楽、音声、ステム分離のためのオープンウェイトモデル {total} 種を、audio.cpp で Python なしにローカル実行。各モデルのライセンス調査結果を出典つきで掲載しています。",
  },
  title: "Mirli で動かせるすべてのモデル",
  lede: "Mirli はモデルを学習しません。ほかの人たちが作ったオープンウェイトのモデル {total} 種 (効果音、音楽、音声、ステム分離) を、audio.cpp を通してあなたのマシン上で動かします。このページには、各モデルのライセンスを読んでわかったことを、参照したすべての出典へのリンクとともに記録しています。",
  stats: {
    total: "カタログのモデル数",
    listed: "最初から有効。残りはオプトイン",
    nonCommercial: "非商用: 生成物を販売できません",
    unconfirmed: "ライセンス未確認",
  },
  install: "Mirli をインストール",
  whatIs: "Mirli とは",
  footer:
    "カテゴリー: {categories}。各項目からモデル自身のリポジトリとライセンスにリンクしています。ここの要約に頼る前に、それらの一次情報を確認してください。",
  categories: {
    sfx: {
      label: "効果音",
      blurb: "フォーリー、衝撃音、環境音のためのテキストからの音声生成。Mirli はもともとこのために作られました。",
    },
    music: {
      label: "音楽",
      blurb:
        "テキストからの作曲。歌詞を受け取れるものや、手持ちのクリップを延長・再生成できるものもあります。",
    },
    voice: {
      label: "音声",
      blurb:
        "音声合成と声質変換。ライセンスはカタログの中で最も制限が厳しく、同意の問題も最も切実です。",
    },
    utility: {
      label: "ユーティリティ",
      blurb: "生成モデルではありません。手持ちの音声をステムに分解します。",
    },
  },
  status: {
    optIn: {
      label: "オプトイン",
      title: "カタログには載っていますが、Settings でオンにするまで表示されません。",
    },
    verified: {
      label: "動作確認済み",
      title:
        "Mirli 上でこのモデルをエンドツーエンドで実行したことがあります。品質やライセンスを保証するものではありません。",
    },
    untested: {
      label: "未検証",
      title: "モデルカードとローダーをもとにカタログ化していますが、ここではエンドツーエンドで実行していません。",
    },
  },
  licence: {
    yes: { label: "商用利用可", short: "商用可" },
    conditional: { label: "商用利用: 条件あり", short: "条件付き" },
    no: { label: "非商用のみ", short: "非商用" },
    unknown: { label: "条件未確認", short: "未確認" },
  },
  engine: {
    title: "ここにあるモデルはすべて audio.cpp で動きます",
    about:
      "<repo>audio.cpp</repo> は ggml ベースの C++ 推論エンジンで、いわば llama.cpp の音声版です。CUDA、HIP/ROCm、Metal、Vulkan、CPU のバックエンドを備えています。Apache-2.0 ライセンスの独立したプロジェクトで、Mirli はその上に作られています。",
    noPython:
      "このリストがこういう形になっている理由は、ひとつの実用的な結果に尽きます。<strong>推論の経路に Python がない</strong>ことです。モデルごとの torch のバージョン固定も、モデルごとの仮想環境も、ドライバーに合わせる CUDA wheel もありません。ネイティブバイナリが 1 つと、モデルごとに量子化した GGUF ファイルが 1 つ。モデルの追加は新しい依存関係ツリーではなく、カタログへの 1 項目の追加で済みます。これだけ長いリストを維持できるのは、そのためです。",
    github: "GitHub の audio.cpp",
    gguf: "Hugging Face の GGUF 変換版",
    howMirli: "Mirli での使い方",
  },
  licenceNote:
    "これらのページのライセンス情報は、リンク先の文書を要約したもので、最終確認日は {date} です。法的助言ではありません。また Mirli はどのモデルの作者とも提携していません。ウェイトは、ユーザー自身のアカウントと規約のもとで Hugging Face からダウンロードされます。企業名やモデル名は誰の成果物かを示すためのもので、それぞれの所有者に帰属します。正式なのはリンク先のライセンス本文です。商用利用については、公開前にモデルごとに本文と照らし合わせて確認してください。",
  taglines: {
    "stable-audio-3-sfx":
      "既定の効果音モデル。44.1kHz ステレオ、8 ステップ、VRAM 約 2.5 GB。",
    "stable-audio-3-small-music":
      "ローダーもサイズも SFX モデルと同じで、音楽向けにファインチューニングしたもの。",
    "ace-step":
      "歌声を生成します。少ないステップ数向けに蒸留されていて、延長、カバー、リペイントができる唯一の掲載モデルです。",
    "minimax-music3":
      "歌詞に対応、VRAM 約 10 GB。5 つのコンポーネントからなるパッケージを読み込む唯一のモデルです。",
    "ace-step-base":
      "Turbo の蒸留元のモデル。遅く、高いガイダンスが必要ですが、品質の上限は高めです。",
    "ace-step-xl-turbo": "ACE-Step 1.5 の XL サイズ。それでも 1 回の生成は 8 ステップです。",
    "stable-audio-3-medium":
      "Small モデルの 2B 版。VRAM は 2 倍、ローダーとライセンスは同じです。",
    heartmula: "Apache-2.0 の音楽生成モデル。ここではまだ実行していません。",
    "minimax-h3":
      "VRAM 約 36 GB。ライセンスで米国、EU、英国、韓国を名指しで除外しています。",
    "htdemucs-sep": "4 ステム: ボーカル、ドラム、ベース、その他。コードは MIT、ウェイトは研究用途のみ。",
    "bs-roformer-sep":
      "参照コードは MIT。チェックポイントのライセンスは、上流のどこにも明記されていません。",
    "mel-band-roformer-sep":
      "ボーカル分離向けの兄弟モデル。作者が MIT と付けていますが、リポジトリのメタデータ上だけです。",
    vibevoice: "MIT ライセンス、最長 10 分の音声。",
    kokoro: "内蔵音声 49 種、ダウンロード 190 MB、Apache-2.0。クローンは不可。",
    chatterbox: "純粋な MIT。売上の上限もアクセス制限もありません。",
    "fish-audio": "研究・非商用のみ。商用利用には書面での契約が必要です。",
    "index-tts2":
      "Hugging Face のリポジトリにはライセンスの記載がありません。bilibili の契約が適用されると考えてください。",
    "index-tts2-5": "月間ユーザー 1 億人未満または売上 10 億人民元未満なら商用利用できます。",
    "higgs-audio-tts":
      "既定では非商用。ただしクレジットを表記すればクリエイターが収益化できる例外があります。",
    vevo2: "コードは MIT、ウェイトは CC-BY-NC-ND。動かすのはウェイトなので、非商用です。",
    "neutts-2e":
      "2 つの出典でライセンスが食い違っています。このページは厳しいほうに従い、売上上限 500 万ドルとしています。",
    "supertonic-3": "VRAM 約 800 MB。Open RAIL-M ライセンスで、その利用制限が付きます。",
    dramabox: "VRAM 約 21 GB、売上上限 1,000 万ドル。生成物を学習に使うことは禁止です。",
    omnivoice: "コードは Apache-2.0、ウェイトは CC-BY-NC。非商用です。",
    "seed-vc": "ここで唯一のコピーレフト。コードにもウェイトにも GPL-3.0 が適用されます。",
    rvc: "コードもウェイトも MIT。同梱のコンポーネントは個別に確認していません。",
    "miocodec-vc": "VRAM 約 700 MB。MIT。上流ではコーデックとして公開されています。",
    "confucius4-tts": "Apache-2.0、14 言語、ボイスクローン対応で、同意に関する条項はありません。",
    "inflect-micro-v2": "パラメーター数 9.36M、約 400 MB、固定の合成音声が 1 つ。Apache-2.0。",
    voxcpm2: "ウェイトもコードも Apache-2.0 で、モデルカードには商用利用可とあります。",
    "moss-tts-local": "OpenMOSS の 2 モデルのうち 4B のほう。Apache-2.0、VRAM 約 8.6 GB。",
    "moss-tts-nano": "パラメーター数 100M、VRAM 約 600 MB。4B 版と同じ Apache-2.0 です。",
    miotts: "Apache-2.0 のベースモデルに Apache-2.0。引き継がれる制限はありません。",
    "irodori-tts-500m-v3": "コンパクトな Irodori。MIT、VRAM 約 1.5 GB。",
    "irodori-tts-600m-v3-voicedesign":
      "声を言葉で説明するだけで、クリップは不要です。MIT で、透かし入り。",
    "irodori-tts-v4-small": "ここで扱う Irodori の最新版。モデルカードではさらに新しい版が案内されています。",
    "dots-tts-soar": "Apache-2.0 でアクセス制限なし。ここにある dots.tts の 3 種のうちの 1 つです。",
    "dots-tts-mf": "Apache-2.0。モデルカードからライセンス本文にリンクされています。",
    "dots-tts-edit": "兄弟モデルは Apache-2.0 ですが、これは「other」とだけ記載し、具体名がありません。",
    "qwen3-tts-0-6b-base": "小型の Qwen3 TTS。Apache-2.0、アクセス制限なし、約 2.5 GB。",
    "qwen3-tts-1-7b-base": "大きいほうの Qwen3 TTS ベースモデル。Apache-2.0、アクセス制限なし、約 3.3 GB。",
    "qwen3-tts-1-7b-customvoice":
      "参照音声から声をクローンします。Apache-2.0 で、同意に関する条項はありません。",
    "qwen3-tts-1-7b-voicedesign": "声をテキストで説明します。クローンはなし。Apache-2.0、アクセス制限なし。",
    "pocket-tts":
      "名前付きの話者 26 人。ウェイトは CC-BY-4.0 で、声ごとに別のライセンスがあります。",
    "pocket-tts-german": "ドイツ語パッケージ。ウェイトのライセンスも声ごとの注意点も同じです。",
    "pocket-tts-italian": "イタリア語パッケージ。ウェイトのライセンスも声ごとの注意点も同じです。",
    "pocket-tts-portuguese":
      "ポルトガル語パッケージ。ウェイトのライセンスも声ごとの注意点も同じです。",
    "pocket-tts-spanish": "スペイン語パッケージ。ウェイトのライセンスも声ごとの注意点も同じです。",
  },
};

export default models;
