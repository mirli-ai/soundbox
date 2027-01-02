import type { Messages } from "../en";

const developers: Messages["developers"] = {
  seo: {
    title: "開発者と AI エージェントのための Mirli: MCP サーバー、HTTP API、インストール",
    description:
      "AI エージェントが Mirli をインストールして動かすのに必要なことを 1 ページに: デスクトップ、Docker、ソースからのインストール、Claude Code・Cursor・VS Code・Codex 向けの MCP 設定、全 MCP ツール、curl で試せる HTTP API、環境変数、ハードウェアの制限。",
  },
  hero: {
    eyebrow: "開発者向け · AI エージェント向け",
    title: "エージェントが Mirli を動かすのに必要なことすべて",
    summary:
      "Mirli は、オープンウェイトのモデルを使って効果音、音楽、音声、クローンした声をあなたのマシン上で生成する、無料のオープンソース (MIT) アプリです。推論は audio.cpp エンジンを通して NVIDIA、Apple、CPU のいずれかのバックエンドでローカルに動くため、アカウントも API キーも生成ごとの費用もありません。1 つのローカルサーバープロセスが、デスクトップと Web の UI、HTTP API、MCP サーバーをすべて 127.0.0.1:17494 で提供し、結果はどれも絶対パス付きのディスク上の WAV ファイルです。",
    identifiers:
      "一部の識別子は旧名のままで、入力するのはそちらです。MCP ツールは <code>soundbox.*</code>、CLI は <code>soundbox</code>、イメージは <code>{image}</code> です。環境変数は <code>MIRLI_*</code> で、旧名の <code>SOUNDBOX_*</code> も引き続き使えます (0.5.0 以前が読むのは旧名だけです)。バージョン {version}。",
    connect: "MCP サーバーを接続する",
    markdown: "このページを Markdown で",
  },
  facts: [
    { label: "サーバー" },
    { label: "MCP エンドポイント", value: "`{url}` (Streamable HTTP)" },
    { label: "ヘルスチェック" },
    {
      label: "認証",
      value:
        "既定ではなし。サーバーはループバックにバインドします。`MIRLI_API_TOKEN` を設定すると `Authorization: Bearer <token>` が必須になります。",
    },
    { label: "出力", value: "ローカルディスク上の WAV ファイル。絶対パスで返します" },
    { label: "ライセンス", value: "MIT (アプリ)。各モデルには独自のライセンスがあります。" },
    { label: "Docker イメージ", value: "`{image}:latest` (amd64)、NVIDIA 向けは `:cuda`" },
    { label: "ソース" },
  ],
  nav: {
    label: "このページの内容",
  },
  sections: {
    install: "インストール",
    connect: "MCP サーバーを接続する",
    tools: "MCP ツール ({count})",
    api: "HTTP API",
    env: "環境変数",
    limits: "ハードウェアと制限",
    docs: "ドキュメント一覧",
  },
  copy: {
    step: "コピー: {title}",
    config: "{client} の設定をコピー",
    configFile: "{client} の設定ファイルをコピー",
  },
  install: {
    intro:
      "方法は 3 つ。どれも最後は 127.0.0.1:17494 の同じサーバーにたどり着き、それが MCP サーバーでもあります。",
    paths: {
      desktop: {
        title: "デスクトップアプリ (Windows、macOS)",
        when: "ユーザー自身の Windows 10/11 x64 または macOS (Apple シリコンか Intel) のマシン。",
        steps: [
          "https://mirli.app/download/ からマシンに合うインストーラー (GitHub の最新リリースにある `x64-setup.exe`、`aarch64.dmg`、`x64.dmg` のいずれか) をダウンロードして実行します。アプリには Node とサーバーが同梱されています。",
          "Windows のインストーラーにはまだ署名がないため、初回起動時に SmartScreen が表示されます。エージェントはこれを通過できないので、ユーザーに確認してもらってください。macOS アプリは署名・公証済みです。",
          "アプリを開いている間、サーバーは `127.0.0.1:17494` で応答します:",
        ],
      },
      docker: {
        title: "Docker (Linux サーバー、NAS、レンタル GPU)",
        when: "ヘッドレスのマシン向け。サーバーと Web UI が 1 つのコンテナに入り、デスクトップアプリはありません。ビルド済みイメージは amd64 のみです。",
        steps: [
          "CPU 版のイメージ。ポートはループバックにのみ公開します:",
          "NVIDIA GPU (NVIDIA Container Toolkit と、CUDA 12.9 に対応したドライバー、GeForce なら 575 以降が必要です):",
          "audio.cpp のランタイムはイメージに含まれています。コンテナ内でモデルを取得します:",
          "各リリースにはバージョンのタグ (`:vX.Y.Z`、`:vX.Y.Z-cuda`) も付いています。`MIRLI_API_TOKEN` を設定しない限り認証はないので、トークンか認証付きプロキシなしで `0.0.0.0:17494` を公開しないでください。localhost 以外の名前で `/mcp` にアクセスするには、その名前を `MIRLI_ALLOWED_HOSTS` に入れる必要があります。",
        ],
      },
      source: {
        title: "ソースから (Linux、または任意の OS)",
        when: "Linux デスクトップ、開発用、arm64 向け。Node 22.12 以降と git が必要です。CLI は npm には公開していません。",
        steps: [
          "クローンしてビルドし、このマシン用の audio.cpp ランタイムをインストールして、サーバーを起動します:",
          "`npx mirli` でポート 17494 にサーバーが起動し、同じアドレスで Web アプリが表示されます。`npx mirli --help` でサブコマンドの一覧が出ます。",
        ],
      },
    },
    rulesTitle: "Mirli をインストールするエージェントへのルール",
    rules: [
      "まずハードウェアを確認します。`GET /api/health` は `device` (`cuda`、`metal`、`cpu` のいずれか)、`gpu_name`、`vram_total_mb`、`vram_free_mb` を返します。",
      "ダウンロードする前に、各モデルにかかるコストを伝えます。`GET /api/models` で `vram_estimate_mb`、`license.name`、`license.commercial` (`yes`、`conditional`、`no` のいずれか) がわかります。了承を得るまで待ってください。",
      "ユーザーの代わりにモデルのライセンスに同意してはいけません。",
      "インストール済みのウェイトは再利用します。ウェイトは `~/.mirli/models` にあり、すべてのプロファイルで共有されます。",
      "ネットワークやファイアウォールの設定は変更しないでください。サーバーはループバックにバインドするので、何も開ける必要はありません。",
    ],
    walkthrough: "詳しい手順: <link>docs/INSTALL-AGENT.md</link>。",
  },
  connect: {
    intro:
      "エンドポイントは <code>{url}</code> の 1 つだけで、Streamable HTTP を使い、既定ではキー不要です。アプリか <code>soundbox</code> サーバーが動いている必要があります。",
    orIn: "または {where} に:",
    source: "書式は<docs>{client} のドキュメント</docs>に基づきます。",
    clients: {
      "claude-code": {
        where: "ターミナルで実行",
        note: '`--scope user` を付けると、すべてのプロジェクトで使えます。アクセストークンを使う場合は `--header "Authorization: Bearer <token>"` を付けてください。',
      },
      cursor: {
        where: "`~/.cursor/mcp.json` (全プロジェクト) または `.cursor/mcp.json` (1 プロジェクト)",
        install: "Cursor に追加",
      },
      vscode: {
        where: "ターミナルで実行",
        file: "`.vscode/mcp.json`",
        install: "VS Code に追加",
      },
      codex: {
        where: "ターミナルで実行",
        file: "`~/.codex/config.toml`",
      },
      gemini: {
        where: "ターミナルで実行",
        file: "`~/.gemini/settings.json` (`httpUrl` は Streamable HTTP、`url` だと SSE の意味になります)",
      },
      zed: {
        where: "Zed の `settings.json`",
      },
      stdio: {
        where: "`claude_desktop_config.json`、またはクライアント自身の MCP 設定",
        note: "Claude Desktop の設定ファイルは stdio サーバーを受け付け、カスタムコネクタは Anthropic のクラウドから接続するため 127.0.0.1 には届きません。stdio ブリッジは動作中のサーバーへ中継するだけで、モデルは読み込みません。`npm run build` 後のソースのチェックアウトと絶対パスが必要で、対応するのは `generate`、`enhance_prompt`、`list_models`、`list_sounds`、`get_sound`、`delete_sound` の 6 ツールです。それ以外は HTTP を使ってください。`MIRLI_URL` と `MIRLI_API_TOKEN` で別のサーバーを指定できます。",
      },
    },
    notes: [
      "MCP サーバーは Mirli のメインプロセス内で動きます。別のデーモンはなく、アプリか `soundbox` サーバーが動いていればツールが使え、動いていなければ接続に失敗します。",
      "URL の末尾にスラッシュは付きません。",
      "上の設定にあるサーバー名 (`soundbox`) はクライアント側のラベルです。どう名付けても、ツール名は `soundbox.*` です。",
      "生成は直列に処理されます。GPU 1 つにつきジョブは 1 つずつで、並列の呼び出しはキューに入ります。1 つのアイデアで複数のテイクがほしいときは `variations` を使ってください。",
      "ツールの呼び出しは音声がディスクに書き込まれるまで待ち、絶対ファイルパスを返すので、MCP でジョブ ID をポーリングする必要はありません。",
      "ライセンスはモデルごとです。`mirli.list_models` は `commercial_use` を yes、conditional、no のいずれかで返します。商用の作業で生成する前に確認してください。",
      "サーバーにはオプションのエージェントスキルが付属しています。`mirli skills install` で `~/.claude/skills/` にコピーされます (`~/.cursor/skills/` に入れるなら `--target cursor`)。",
    ],
  },
  tools: {
    intro:
      "ビルド時にサーバーのソースから読み込んでいるので、この一覧はサーバーが登録するものそのものです。説明文は、サーバーがモデルに送るものです。<code>?</code> は省略可能な引数を表します。グループ別の解説は<reference>MCP リファレンス</reference>にあります。",
    noArgs: "引数なし。",
  },
  api: {
    intro:
      "MCP を使わずに、同じサーバーを直接。スクリプト、ゲームエンジン、MCP クライアントでないものから使うのに便利です。",
    rules: [
      "ベース URL は `http://127.0.0.1:17494`、入出力は JSON です。",
      "`Host` ヘッダーは `localhost`、`127.0.0.1`、`[::1]` (または `MIRLI_ALLOWED_HOSTS` にある名前) である必要があり、それ以外は `403` になります。これは DNS リバインディングを防ぐためです。",
      "`/api/` 以下の `POST`、`PUT`、`PATCH`、`DELETE` には `Content-Type: application/json` (アップロードなら生の音声タイプ) か `X-Soundbox` ヘッダーが必要で、ないと `403` になります。",
      "`MIRLI_API_TOKEN` を設定すると、`/api/*`、`/v1/*`、`/mcp`、`/files`、`/artwork` に `Authorization: Bearer <token>` が必要になります。`GET /api/health` は認証なしのままです。",
    ],
    examples: [
      {
        title: "動いているか、どんなハードウェアか",
        text: "バージョン、`device` (`cuda`、`metal`、`cpu` のいずれか)、GPU 名、VRAM、読み込み中のモデル、キューの長さ。トークンを設定していても認証なしで使えます。",
      },
      {
        title: "どんなモデルがあるか",
        text: "有効なモデルすべてを、`status` (`installed`、`loaded` など)、ライセンス、`max_duration_s`、`vram_estimate_mb` とともに返します。",
      },
      {
        title: "モデルをダウンロードする",
        text: "`202 { job_id }` を返します。JSON の本文がない POST には `X-Soundbox` ヘッダーが必要です。",
      },
      {
        title: "1 回の呼び出しで生成して WAV を受け取る",
        text: "`POST /api/render` はジョブを 1 つ実行して待ち、`200 audio/wav` で応答します。本文は `/api/generate` か `/api/speak` の本文です。入力が不正なら `400`、キューが満杯なら `429` です。",
      },
      {
        title: "生成をキューに入れてジョブを追う",
        text: "`POST /api/generate` は `202 { job_id }` を返します。`status` が `done` になるまで `GET /api/jobs/{id}` (Server-Sent Events なら `GET /api/jobs/{id}/events`) をポーリングし、`result.sounds` を読みます。",
      },
      {
        title: "音とそのファイルを探す",
        text: "`GET /api/sounds` でライブラリを検索します。各サウンドには `path` (絶対パス) と `duration_s` が含まれます。",
      },
      {
        title: "生成しながら音声をストリーミングする",
        text: '`POST /api/speak/stream` は base64 の 16 ビット PCM を Server-Sent Events で送ります。`format: "pcm"` なら生の PCM です。ジョブではないので GPU を占有し、キューには入らず (使用中なら `409`)、接続を閉じるとキャンセルされます。',
      },
    ],
    reference: "全ルートの本文と応答: <link>HTTP API リファレンス</link>。",
  },
  env: {
    intro: "ビルド時に<link>環境変数のページ</link>の表から読み込んでいます。",
  },
  limits: [
    { label: "NVIDIA GPU", value: "CUDA。ACE-Step 1.5 Turbo なら 8 GB の VRAM で足ります。MiniMax Music 3 は約 10 GB 必要です。" },
    { label: "Apple シリコン", value: "Metal。Apple シリコンと Intel 向けのインストーラーがあります。" },
    {
      label: "AMD または Intel の GPU",
      value: "`MIRLI_AUDIOCPP_BACKEND=vulkan` を設定しない限り CPU で動きます。検証済みモデルでの Vulkan の動作はまだ確認できていません。",
    },
    { label: "GPU なし", value: "動きますが遅く、GPU なら数秒のクリップが CPU では数分かかります。" },
    { label: "ディスク", value: "モデルのウェイトは 1 つあたり 1〜10 GB で、`~/.mirli/models` に置かれます。" },
    { label: "クリップの長さ", value: "`duration_s` は 0.5〜300 で、各モデル自身の `max_duration_s` に丸められます (`mirli.list_models` を参照)。" },
    { label: "同時実行", value: "GPU 1 つにつきジョブは 1 つずつで、残りはキューに入ります。ストリームはキューに入らず、GPU が使用中なら `409` を返します。" },
    { label: "長い生成", value: "`/api/render` はリクエストを開いたまま待ちます。タイムアウトが約 100 秒のプロキシの後ろでは、`/api/generate` を使ってジョブを追ってください。" },
    { label: "プラットフォーム", value: "Windows 10/11 x64、macOS、Linux x64 (AppImage、.deb) 向けのデスクトップインストーラー。Linux arm64 はソースか Docker で実行します。Docker イメージは amd64 のみです。" },
  ],
  docs: {
    items: [
      { label: "コーディングエージェントでインストール", blurb: "エージェント向けに書いた手順ガイド。" },
      { label: "インストール", blurb: "CLI、audio.cpp のバックエンド、モデル、Docker、アクセストークン、全環境変数。" },
      { label: "MCP リファレンス", blurb: "全ツールと引数、stdio ブリッジ、テレメトリ、スキル。" },
      { label: "HTTP API", blurb: "全ルート、リクエストのルール、ジョブとモデルの形式。" },
      { label: "音声のストリーミング", blurb: "SSE と生 PCM の音声ストリーム、クライアントの例つき。" },
      { label: "audio.cpp", blurb: "ネイティブエンジン、そのバックエンドと選び方。" },
      { label: "モデル", blurb: "動かせるすべてのモデルとそのライセンス。" },
    ],
    filesTitle: "機械可読なファイル",
    files: [
      "同じ内容のプレーンな Markdown。",
      "言語モデル向けに厳選したサイトの案内図 (llmstxt.org)。",
      "このページと MCP、API、インストールのドキュメントを 1 ファイルにまとめたもの。",
      "このサーバーの MCP Registry のエントリー。",
      "コードのビルド、テスト、変更の方法 (コーディングエージェント向け)。",
    ],
  },
};

export default developers;
