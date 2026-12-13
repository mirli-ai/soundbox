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
    title: "プレスキット | Mirli",
    description:
      "自分のパソコンで声、音楽、効果音を作る無料アプリ Mirli を取り上げる方へ。引用できる紹介文、ファクトシート、動画、スクリーンショット、ロゴをご用意しています。",
    imageAlt: "Mirli プレスキット",
  },
  hero: {
    eyebrow: "プレスキット",
    title: "Mirli について書く方、撮る方へ",
    lede: "このページの素材はすべて、Mirli を紹介する記事や動画で自由にお使いいただけます。クレジットを入れていただけるとうれしいです。数値は README、モデルカタログ、1 台のマシンで計測した結果に基づいており、下のファイルはどれも直接ダウンロードできます。",
    films: "動画",
    facts: "ファクトシート",
    contact: "お問い合わせ",
  },
  describe: {
    title: "ひとことで言うと",
    body: "どれもそのまま引用してください。Mirli は 1 語で、M は大文字です。",
    copy: "コピー",
    line: {
      label: "1 文",
      copyLabel: "1 文の紹介をコピー",
      text: "Mirli は、オープンな AI モデルを使って声、音楽、効果音を自分のパソコンで作る、無料でオープンソースのスタジオです。アカウントは不要で、何もアップロードされません。",
    },
    short: {
      label: "短い段落",
      copyLabel: "短い段落の紹介をコピー",
      text: "Mirli は、音声、クローンした声、ボーカル入りの歌、インスト曲、効果音を自分のパソコンで作る、Windows、macOS、Linux 向けの MIT ライセンスの無料アプリです。オープンウェイトのモデルをネイティブのランタイムでオフライン実行するため、Python もアカウントも必要ありません。ElevenLabs や Suno の代わりにローカルで使えるアプリです。",
    },
    paragraph: {
      label: "長い段落",
      copyLabel: "長い段落の紹介をコピー",
      /** `{tools}` is the MCP tool count. */
      text: "Mirli は、声、音楽、効果音を自分のパソコンで作る、Windows、macOS、Linux 向けの無料のオープンソースアプリです。音声では、45 の音声合成モデルと、すぐに使える 8 つのスターターボイスがあり、最大 5 本の短いクリップから声をクローンすることもできます。ストリーミングでは、RTX 5080 で約 0.2 秒後に最初の音声が出ます。音楽では、スタイルのプロンプトからインスト曲を、歌詞を渡せばそれを歌う 1 曲を作れます。できた曲を伸ばす、別のスタイルでカバーする、一部だけ作り直す、ステムに分けるといったこともできます。マルチトラックのスタジオでは声、音楽、効果音を 1 本のタイムラインに並べられ、オーディオブックエディターでは原稿を登場人物ごとに声を割り当てて ACX 基準のファイルに仕上げられます。すべてのモデルは C++ ランタイムの audio.cpp で動くため、Python のインストールは不要で、データがマシンの外に出ることもありません。{tools} 種のツールを備えた MCP サーバーにより、Claude Code や Cursor などのエージェントがプロジェクトの中に直接音を作れます。Mirli は MIT ライセンスです。各モデルのライセンスはダウンロード前に表示されます。",
    },
    about: {
      label: "Mirli について (記事の末尾用)",
      copyLabel: "「Mirli について」の段落をコピー",
      text: "Mirli は、Anthony Saviano が創業した、無料でオープンソースの AI サウンドスタジオです。オープンなモデルを使い、ユーザー自身のパソコンで音声、音楽、効果音を作ります。ライセンスは MIT です。旧名は Soundbox です。mirli.app · github.com/mirli-ai/soundbox",
    },
  },
  films: {
    title: "動画",
    body: "1 本につきテーマを 1 つに絞った短い動画が 5 本あります。Mirli を紹介する記事や動画で、そのままでも編集してもお使いいただけます。クレジットを入れていただけるとうれしいです。どれも 10 MB 未満の H.264 MP4 で、X にそのまま投稿できます。",
    vertical: "縦型",
    poster: "ポスター",
    /** The films, by id: the title and what each one is good for. */
    items: {
      tour: {
        title: "Mirli をご紹介",
        goodFor:
          "アプリを 1 画面ずつ見ていきます。声、音楽、効果音、タイムライン、オーディオブック、エージェントの順です。ナレーションは Atlas です。",
      },
      voices: {
        title: "キャストをご紹介",
        goodFor:
          "8 つのスターターボイスが 1 行ずつ自己紹介します。Marisol はスペイン語で話します。",
      },
      music: {
        title: "歌を 1 曲作る",
        goodFor:
          "音楽ページの「Sunday Coat」をスタジオで開きます。ステム、エフェクト、ピアノロール、最後のミックスまで。",
      },
      claude: {
        title: "Claude に頼むだけ",
        goodFor:
          "Claude のチャットで Mirli プラグインを入れ、『A Christmas Carol』のスクルージの場面を組み立てます。まず声、次に周りの音です。",
      },
      audiobooks: {
        title: "原稿からオーディオブックへ",
        goodFor:
          "ブックエディターで開いた『A Christmas Carol』。ナレーター、スクルージ、フレッドが読みます。",
      },
      voicesVertical: {
        title: "キャストをご紹介 (縦型)",
        goodFor:
          "8 つの声がさっとごあいさつ。Shorts、Reels、TikTok 向けの編集です。",
      },
      musicVertical: {
        title: "歌を 1 曲作る (縦型)",
        goodFor:
          "「Sunday Coat」のサビを 18 秒でばらして、また組み立てます。",
      },
    },
  },
  /**
   * The Voice and Music sections. In `points`, `<b>` sets a point's opening
   * words in bold. `film` and `shots` name what to use from this page.
   */
  voice: {
    title: "音声",
    lead: "セリフを入力すると、Mirli が読み上げます。声は 8 つのスターターボイス、50 を超えるモデル内蔵の声、自分の録音からクローンした声から選べます。すべて自分のマシンで動くので、文字数に応じた課金もアップロードもありません。",
    points: [
      "<b>スターターキャスト。</b>初回起動の時点で、Voice Lab に 8 つの声が入っています。Juno (サポート担当)、Atlas (ナレーター)、Sol (睡眠と集中のガイド)、Pip (おやすみ前の読み聞かせ)、Marisol (コンシェルジュ、スペイン語)、Wren (ゲームキャラクター)、Otis (ラジオパーソナリティ)、Dex (コーディングエージェント) です。Kokoro (Apache 2.0) と Chatterbox (MIT) で動きます。Wren と Otis は CC0 の話者からクローンしているので、実在の誰かの声をコピーしてはいません。",
      "<b>45 の音声モデル。</b>Kokoro、Chatterbox、IndexTTS 2、Fish Audio S2 Pro、VibeVoice、Higgs Audio v3、Qwen3-TTS、CosyVoice 3 などがあります。",
      "<b>クローン。</b>1 人の話者のクリップを 1 本から 5 本、録音またはアップロードします。Voice Lab に保存され、アプリのどこでも使えます。",
      "<b>読み方の指定。</b>対応するモデルでは、セリフをどう読むかを指定できます。Chatterbox の誇張度、Qwen3-TTS の文章による指示 (「whispering, tense」など。ささやき声で緊張した感じ、という意味)、IndexTTS 2 の感情です。台本全体にも 1 行ごとにも指定できます。",
      "<b>声を比べる。</b>同じセリフを 2 つから 4 つの声で読ませて、並べて聞き比べられます。",
      "<b>台本とシーン。</b>台本をスタジオに貼り付け、1 行ごとに声を割り当て、その下に音楽と効果音を敷きます。",
      "<b>ストリーミング音声。</b>VoxCPM2 を使うと RTX 5080 で約 0.2 秒後に最初の音声が出ます。server-sent events または生の PCM で受け取れ、ゲームのセリフやライブのエージェントに向いています。",
      "<b>声質変換。</b>録音の演技はそのままに、話者だけを自分でクローンした声に入れ替えます (RVC、Seed-VC など)。",
      "<b>同意。</b>クローンのページでは、他人の声をクローンするには本人の許可が必要だと案内しています。生成物を販売できるかどうかは、各モデルのライセンスで決まります。",
    ],
    film: "動画: キャストをご紹介",
    shots: "スクリーンショット: Voice Lab、声のクローン",
  },
  music: {
    title: "音楽",
    lead: "スタイルを説明すればインスト曲が、歌詞を付ければそれを歌う 1 曲ができます。そこからさらに手を入れられます。長くする、別のジャンルでカバーする、一部だけやり直す、ステムにばらす、といったことができます。",
    points: [
      "<b>インスト曲とループ</b>をスタイルのプロンプトから作ります。楽器はチップで選び、テンポとキーは入力欄で指定でき、一度に 4 バージョンまで作れます。",
      "<b>ボーカル入りの歌</b>を、[verse] と [chorus] のタグを付けた歌詞から、ACE-Step または MiniMax Music 3 で作ります。プロンプトアシスタントにスタイルから歌詞の下書きを書かせることもできます。",
      "<b>延長。</b>曲を最長 5 分まで伸ばし、その先の展開も指示できます。",
      "<b>カバー。</b>曲を新しいスタイルで作り直します。原曲にどれだけ寄せるかはスライダーで決めます。",
      "<b>リペイント。</b>一部だけを作り直し、残りはそのままにします。",
      "<b>ステム。</b>どの曲もボーカル、ドラム、ベース、その他に分けて (HTDemucs、RoFormer)、そのままスタジオのレーンに置けます。",
      "<b>MIDI から楽器へ。</b>ノートを弾くか描いて、楽器を言葉で説明すると (「solo violin, warm vibrato」など。温かいビブラートのバイオリンソロ、という意味)、モデルがそのメロディを演奏します。VSCO 2 Community Edition (CC0) の無料のサンプリング音源も使えます。",
      "<b>モデル。</b>ACE-Step 1.5 (Turbo、Base、XL。MIT ライセンス)、Stable Audio 3.0 Small と Medium、MiniMax Music 3、HeartMuLa。",
      "<b>まず聴いてみる。</b>mirli.app/music に 61 曲のサンプルがあり、それぞれ生成に使ったプロンプトが付いています。",
    ],
    film: "動画: 歌を 1 曲作る",
    shots: "スクリーンショット: 音楽",
  },
  sfx: {
    title: "効果音とサウンドライブラリ",
    /** `{sounds}` and `{groups}` are the library's counts. */
    body: "素材、動き、空間を説明すると、フォーリー、ゲームの音、UI の音、継ぎ目なくループする環境音が WAV ファイルでできます。各テイクには生成に使ったプロンプト、モデル、シードが残り、無音になったり音割れしたりしたレンダリングは自動で作り直されます。出来合いの音が欲しい方のために、mirli.app/sfx/library には {groups} のグループに分かれた {sounds} 個の無料サウンドがあります。Mirli Sound Licence のもとで商用利用も無料、クレジット表記も不要です。",
  },
  studio: {
    title: "スタジオとオーディオブック",
    body: "スタジオはマルチトラックのタイムラインで、エフェクトラック、MIDI とピアノロール、ミックスダウン、書き出しを備えています。オーディオブックエディターは、EPUB、PDF、Word ファイル、ウェブページ、または同梱の 42 冊のパブリックドメインの名作を読み込み、登場人物ごとに声を割り当て、読み方を直し、ナレーションの下で自動的に音量が下がる音楽と環境音を加え、各章を ACX の基準値に合わせてマスタリングし、MP3、チャプター付き M4B、FLAC、WAV で書き出します。本はアプリの中で本文を追いながら再生でき、単体で動くウェブプレーヤーやポッドキャストのフィードとして書き出すこともできます。",
  },
  agents: {
    title: "エージェントと開発者向け",
    /** `{tools}` is the MCP tool count. */
    body: "Mirli は {tools} 種のツールを備えた MCP サーバーをローカルで動かすので、Claude Code、Cursor などの MCP クライアントから、音を作る、セリフに声を当てる、ストーリーやオーディオブックを組み立てる、ファイルをプロジェクトに保存する、といったことができます。ゲーム全体のサウンドパスを含む 3 つのエージェントスキルも付属します。ローカルの HTTP API と、OpenAI 互換の /v1/audio/speech と /v1/audio/transcriptions のルートがあるので、既存のツールはそのまま Mirli を使えます。",
  },
  audiences: {
    title: "こんな方に",
    body: "5 つの切り口と、それぞれの読者に向けた記事に合う動画とスクリーンショットです。",
    caution:
      "モデルで作ったものを販売する前に、ライセンスバッジを確認してください。Stable Audio 3.0 のモデルは Stability AI Community ライセンスで、商用利用できるのは年間収益が 100 万ドル未満の場合です。また、音声モデルの中には非商用のものもあります。",
    /** The cards, by id. `{total}` is the model count and `{tools}` the MCP tool count. */
    items: {
      games: {
        title: "ゲーム開発者",
        body: "ゲームに必要な音をすべて自分のマシンで作れます。足音、ドア、アイテム取得、UI のクリック、ループする環境音、メニューのテーマ曲、そして Wren のような声で読むキャラクターのセリフ。音声は約 0.2 秒でストリーミングが始まるので、リアルタイムの会話にも使えます。ゲームのサウンドパスのスキルを持つエージェントなら、音を一式作ってゲームのプロジェクトに入れるところまでできます。Mirli ブログの Godot の例がその実例です。",
        film: "動画: Claude に頼むだけ",
        shots: "スクリーンショット: エージェント、効果音",
      },
      video: {
        title: "YouTuber と動画クリエイター",
        body: "動画のナレーション、イントロ、BGM、効果音を作れます。使い切るクレジットはなく、何もアップロードされません。Atlas や Otis などのスターターボイスでナレーションを付けることも、自分の声を一度クローンして毎回の動画で使うこともできます。各モデルにライセンスバッジが表示されるので、商用利用できるかどうかを公開前に確認できます。",
        film: "動画: Mirli をご紹介",
        shots: "スクリーンショット: スタジオ",
      },
      audiobooks: {
        title: "オーディオブックとポッドキャストの制作者",
        body: "原稿を完成したオーディオブックに仕上げます。ナレーターと登場人物ごとの声を決め、読み方は一度直せば済み、各章の下に音楽とルームトーンを敷き、ACX チェックを通してから M4B や MP3 に書き出します。ポッドキャストやオーディオドラマにも同じスタジオが使え、ポッドキャストのフィードとして書き出すこともできます。",
        film: "動画: 原稿からオーディオブックへ",
        shots: "スクリーンショット: オーディオブックのキャスト、ACX チェック、Listen",
      },
      musicians: {
        title: "ミュージシャンとソングライター",
        body: "歌詞から曲のスケッチを作り、3 つのジャンルで試し、気に入ったバージョンを伸ばし、ステムに分けてスタジオで作り込めます。MIDI キーボードでメロディを弾いて、モデルにストリングスやブラスで演奏させることもできます。",
        film: "動画: 歌を 1 曲作る",
        shots: "スクリーンショット: 音楽",
      },
      developers: {
        title: "ローカル AI とエージェントの開発者",
        body: "{total} のオープンなモデルを 1 つのアプリと 1 つの API で扱え、すべて Python なしのネイティブ C++ ランタイムで動きます。{tools} 種のツールを備えた MCP サーバー、OpenAI 互換の音声ルート、ヘッドレスマシン向けの Docker、エージェントが自力で進められるインストールガイドがそろっています。",
        film: "動画: Claude に頼むだけ",
        shots: "スクリーンショット: モデル、エージェント",
      },
    },
  },
  facts: {
    title: "ファクトシート",
    /** The fact sheet's rows, by id: the term and what it says. */
    items: {
      price: { term: "価格", detail: "無料。サブスクリプションもクレジットもアカウントもありません。" },
      licence: {
        term: "ライセンス",
        detail:
          "Mirli 自体は MIT です。各モデルのウェイトには独自のライセンスがあり、ダウンロード前に表示されます。生成物で何ができるかは、そのライセンスで決まります。",
      },
      makes: {
        term: "作れるもの",
        detail:
          "音声とクローンした声、ボーカル入りの歌、インスト曲、効果音と環境音のループ、声質変換、ステム分離、マルチトラックのミックス、オーディオブック。",
      },
      models: {
        term: "モデル",
        /** `{total}`, `{verified}` and `{optIn}` are the catalog's counts. */
        detail:
          "カタログに {total} モデル。うち {verified} つはエンドツーエンドで検証済みで最初から有効です (Stable Audio 3.0 SFX、Stable Audio 3.0 Small Music、ACE-Step 1.5 Turbo、MiniMax Music 3)。ほかに {optIn} 種のモデルを有効にでき、うち 45 が音声合成です。",
      },
      voices: {
        term: "声",
        detail:
          "Voice Lab ですぐ使えるスターターボイスが 8 つ、モデル内蔵の声が 50 以上。1 本から 5 本のクリップで声をクローンすることもできます。",
      },
      runsOn: {
        term: "動作環境",
        detail:
          "あなた自身のパソコン。モデルをダウンロードしたあとはオフラインで使えます。NVIDIA GPU では CUDA、Apple シリコンでは Metal を使います。対応 GPU がない場合は CPU で動き、クリップ 1 つに数秒ではなく数分かかります。",
      },
      runtime: {
        term: "ランタイム",
        /** `<link>` goes to the audio.cpp repository. */
        detail:
          "ネイティブの C++ ランタイム <link>audio.cpp</link>。Python も CUDA Toolkit もインストール不要です。",
      },
      install: {
        term: "インストール",
        detail:
          "Windows 10 / 11 (x64)、macOS (Apple シリコンと Intel、署名と公証済み)、Linux x64 は AppImage または .deb、ヘッドレスサーバー向けには Docker。",
      },
      agents: {
        term: "エージェント向け",
        detail:
          "{tools} 種のツールを備えた MCP サーバー、3 つのエージェントスキル (ゲーム全体のサウンドパスを含む)、ローカルの HTTP API、OpenAI 互換の音声合成と文字起こしのルート。",
      },
      data: {
        term: "データ",
        detail:
          "音声は ~/.mirli 以下に WAV ファイルとして保存され、ライブラリはその隣にある SQLite ファイル 1 つです。どこにも送信されません。",
      },
      formerly: {
        term: "旧名",
        detail: "Soundbox。GitHub のリポジトリは github.com/mirli-ai/soundbox です。",
      },
      founder: { term: "創業者", detail: "Anthony Saviano" },
    },
  },
  timings: {
    title: "生成にかかる時間",
    body: "RTX 5080 (16 GB) と audio.cpp 0.9.2 で計測しました。ウォームはモデルが読み込み済みの状態です。小さめの GPU では遅くなり、CPU だけだと同じクリップに数分かかります。",
    request: "リクエスト",
    model: "モデル",
    time: "時間",
    /** The table's rows, by id: what was asked for and how long it took. */
    rows: {
      sfx: { what: "5 秒の効果音", time: "ウォーム 1.3 秒、コールド 11.8 秒" },
      instrumental: { what: "10 秒のインスト曲", time: "8.0 秒" },
      song: { what: "15 秒の歌詞付きの歌", time: "ウォーム 15 秒、初回読み込み 151 秒" },
      orchestral: { what: "15 秒のオーケストラ曲", time: "42 秒" },
      speech: { what: "ストリーミングしたセリフの最初の音声", time: "約 0.2 秒" },
    },
  },
  stills: {
    title: "スクリーンショットと GIF",
    body: "動作中のアプリから撮影しました。クリックすると原寸のファイルが開きます。",
    gifs: "GIF",
    /** The screenshots and GIFs, by id: alt text and caption. */
    items: {
      dashboard: {
        alt: "ダークテーマの Mirli のホーム画面: スタジオ、音楽、効果音へのショートカットの下に、最近作ったサウンドが並ぶ",
        caption: "ホーム。スタジオ、音楽、効果音へのショートカットがあります。",
      },
      dashboardLight: {
        alt: "ライトテーマの Mirli のホーム画面: スタジオ、音楽、効果音へのショートカットの下に、最近作ったサウンドが並ぶ",
        caption: "ライトテーマのホーム。",
      },
      voiceLab: {
        alt: "Voice Lab: 保存した声をカードと表で表示。クリップからクローンした声とモデル内蔵の声があり、それぞれの読み上げ回数つき",
        caption: "Voice Lab。スターターボイス、内蔵の声、クローンした声をここで管理します。",
      },
      voiceClone: {
        alt: "声のクローン: 1 人の話者のクリップを 5 本までアップロードまたは録音するエリア、クリップのタイマー、声の名前、モデル、メモの入力欄",
        caption: "1 人の話者のクリップ 5 本までから声をクローンします。",
      },
      studio: {
        alt: "Mirli のスタジオ: 3 人の声に割り当てた台本の下に、ナレーション、セリフ、音楽、環境音、効果音が 5 つのレーンに並ぶタイムライン",
        caption: "スタジオ。タイムラインの上に、3 人の声に割り当てた台本があります。",
      },
      music: {
        alt: "Music ページ: モデル、ライセンス、歌詞のスイッチ、スタイル、テンポを指定するフォームの隣に生成曲 7 曲が並び、1 曲をプレーヤーで再生中",
        caption: "音楽のページでは、スタイルのプロンプトか歌詞を入力します。",
      },
      sfx: {
        alt: "SFX ページ: プロンプト入力欄の隣に、ライセンスバッジ、モデル、長さ付きの効果音が 10 個並ぶ",
        caption: "効果音のページ。各テイクにプロンプト、モデル、シードが残ります。",
      },
      audiobookCast: {
        alt: "オーディオブックエディター: 章のリスト、誰が読むかのタグが付いた章の段落、ナレーターと各登場人物の声とモデルを決める Cast タブ、その章のタイムライン",
        caption: "オーディオブックエディター。ナレーターと登場人物それぞれに声を割り当てます。",
      },
      audiobookAcx: {
        alt: "ACX プリセットを選んだオーディオブックの書き出しダイアログ: 各章の RMS、ピーク、ノイズフロア、ルームトーンに合格か不合格かが表示されている",
        caption: "オーディオブックを書き出す前の ACX チェック。",
      },
      listenPlayer: {
        alt: "全画面の Listen プレーヤー: 本の本文で読み上げ中の段落がハイライトされ、その下に再生コントロール",
        caption: "Listen。本文を追いながら聴けます。",
      },
      agents: {
        alt: "Agents ページ: その日の呼び出し回数、コピーして使える接続コマンド、接続済みの MCP クライアント",
        caption: "Agents ページには、接続した MCP クライアントと、それぞれが呼び出した内容が表示されます。",
      },
      models: {
        alt: "Models ページ: Fast、Balanced、Quality、Max の各パックが、効果音、音楽、音声のモデルを 1 つずつサイズとともに示している",
        caption: "モデルパックは、効果音、音楽、音声のモデルを 1 つずつインストールします。",
      },
      threeModels: {
        alt: "同じプロンプトとシードを Stable Audio 3.0 Small Music、MiniMax Music 3、ACE-Step 1.5 Turbo で生成し、RTX 5080 で計測した生成時間を並べたもの",
        caption: "同じプロンプトを 3 つの音楽モデルで。生成時間つき。",
      },
    },
  },
  brand: {
    title: "マーク、カラー、書体",
    body: "マークは、音の波から始まる一筆書きの M を、角の丸いタイルに載せたものです。背景に合うほうのタイルをお使いください。色の変更や描き直しはご遠慮ください。",
    png: "PNG、1024 px",
    /** The two versions of the mark, by id. */
    marks: {
      dusk: { label: "Dusk タイル", alt: "Mirli のマーク、Dusk タイル" },
      paper: { label: "Paper タイル", alt: "Mirli のマーク、Paper タイル" },
    },
    colours: "カラー",
    /** What each brand colour is for, by id. The names themselves stay English. */
    colourUses: {
      dusk: "ダークテーマの背景。純粋な黒ではなく、暖かみのある濃いグレーです。",
      paper: "ライトテーマの背景、そしてダークテーマでの文字色。",
      ink: "ライトテーマでの文字、マーク、ボタン。",
      chalk: "ダークテーマでのラベルと補助的な文字。",
      beak: "音が鳴っている場所を示す色。再生ヘッドや実行中のモデルなど。点や細い線に使い、文字には使いません。",
    },
    type: "書体",
    /** `<display>`, `<inter>` and `<courier>` set each font's name in that font. */
    typeBody:
      "<display>Big Shoulders Display</display> は縦長のポスター用書体で、マーク、ワードマーク、ページタイトルにのみ使います。<inter>Inter</inter> はインターフェースと長く読む文章すべてに、<courier>Courier Prime</courier> はラベルと各サウンドの下のログ行に使います。3 つとも SIL Open Font License のもとで無料です。",
  },
  links: {
    title: "リンク",
    items: {
      download: "Mirli をダウンロード",
      source: "GitHub のソースコード",
      release: "GitHub の最新リリース",
      docs: "ドキュメント",
      voices: "声",
      music: "音楽のサンプル",
      sfx: "効果音のサンプル",
      sfxLibrary: "無料のサウンドライブラリ",
      studio: "スタジオ",
      audiobooks: "オーディオブック",
      models: "モデルとライセンス",
      mcp: "MCP サーバー",
    },
  },
  contact: {
    title: "お問い合わせ",
    /** While a press address is set: `{email}` is it, `{investorEmail}` the investors' address. */
    email:
      "Mirli の創業者は Anthony Saviano です。取材、レビューに関するご質問、別形式のファイルのご希望は <mail>{email}</mail> までメールでどうぞ。投資家・パートナーの方は <invest>{investorEmail}</invest> までご連絡ください。",
    /** While there is no press address yet. */
    issue:
      "取材、レビューに関するご質問、別形式のファイルのご希望は、<issue>GitHub で Issue を作成</issue>してください。",
  },
};

export default press;
