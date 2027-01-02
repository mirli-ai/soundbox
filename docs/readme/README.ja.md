<div align="center">

# Mirli

**ElevenLabs と Suno に代わる、無料・オープンソースのローカルアプリ。**

AI による効果音の生成、作曲と歌の生成、音声合成、ボイスクローンを、オープンウェイトのモデルを使って自分のコンピューターで行うアプリです。すべてをマルチトラックのタイムラインに並べたり、音声をゲームやチャットエージェントにストリーミングしたり、Claude Code、Cursor などの MCP エージェントに操作を任せたりできます。アカウントもクレジットも不要で、オフラインでも動きます。MIT ライセンスです。

[ダウンロード](#ダウンロード) · [機能](#機能) · [エージェント向け](#エージェント向け) · [モデル](#モデル) · [ドキュメント](#ドキュメント) · [Web サイト](https://mirli.app/ja/) · [Patreon](https://patreon.com/soundboxai)

[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · **日本語** · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

[![最新リリース](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT ライセンス](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![MCP サーバー](https://img.shields.io/badge/MCP-27%20tools-6b4fbb)](../../docs/MCP.md)
[![Patreon](https://img.shields.io/badge/Patreon-support-f96854?logo=patreon&logoColor=white)](https://patreon.com/soundboxai)

<img src="../../site/public/product/app-studio.webp" alt="Mirli のスタジオ: 3 人の声に割り当てた台本の下に、ナレーション、セリフ、音楽、環境音、効果音が 5 つのレーンに並ぶタイムライン。隣にライブラリ" width="880">

</div>

> Mirli の旧名は Soundbox で、リポジトリはその名前のままです。コマンドは `mirli`、MCP ツールは `mirli.*` です。旧来の `soundbox` コマンドと `soundbox.*` のツール名も引き続き使えます。環境変数は `MIRLI_*` で、旧名の `SOUNDBOX_*` も引き続き使えます。

## 機能

**効果音と環境音。** 素材、動作、空間を入力すると、フォーリー、ゲーム用の効果音、UI 音、継ぎ目のない環境音ループが WAV ファイルで手に入ります。[サンプルを聴く](https://mirli.app/ja/sfx/) · [プロンプトのガイド](../../docs/GENERATING.md)

**音楽と歌。** スタイルのプロンプトからインスト曲やループを、歌詞からボーカル入りのフルソングを作れます。曲の延長、別スタイルでのカバー、一部分のリペイントもできます。[曲を聴く](https://mirli.app/ja/music/)

**音声合成とボイスクローン。** Kokoro から Chatterbox、IndexTTS 2、Fish Audio S2 Pro まで、45 の音声モデルに対応。録音またはアップロードした最大 5 本のクリップから声をクローンし、Voice Lab に保存してどこでも再利用できます。声質変換を使えば、録音を別の声に変えられます。

**音声のストリーミング。** `POST /api/speak/stream` は、セリフの生成中から音声を Server-Sent Events または生の 16 ビット PCM で送ります。ゲームのセリフやリアルタイムのチャットエージェント向けです。RTX 5080 では、VoxCPM2 が約 0.2 秒で最初の音声を返します。[ストリーミングのドキュメント](../../docs/STREAMING.md)

**ステム分離。** HTDemucs や RoFormer のモデルで、どんな曲もボーカル、ドラム、ベース、その他に分けられます。

**マルチトラックスタジオ。** エフェクトラック、MIDI とピアノロール、ミックスダウンと書き出しを備えたタイムラインです。台本を貼り付け、保存した声を各セリフに割り当て、その下に音楽、環境音、効果音を敷けます。[スタジオのドキュメント](../../docs/STUDIO.md)

**エージェント、MCP、API。** Claude Code、Cursor などのクライアント向けに 27 のツールを備えた MCP サーバー、ゲームの効果音を一通り作るものを含む 3 つのエージェントスキル、ローカルの HTTP API、そして OpenAI 互換の `/v1/audio/speech` と `/v1/audio/transcriptions` のルートがあります。

**すべてがあなたのマシンに。** カタログには 67 のモデルがあり、うち 4 つは検証済みで最初から有効です。どれもダウンロード前にライセンスが表示されます。データはすべて `~/.mirli` 以下の SQLite ファイル 1 つと WAV のフォルダーに収まります。プロファイルを使えば、ゲームやクライアントごとに別々のライブラリを持てます。クラウドのモデルも使いたい場合は、カスタムエンドポイントで自分の ElevenLabs や fal のキーを使えます。

<picture>
  <source media="(prefers-color-scheme: light)" srcset="site/public/product/app-dashboard-light.webp">
  <img src="../../site/public/product/app-dashboard.webp" alt="Mirli のダッシュボード: アイコンのサイドバー、Studio・Music・SFX へのショートカット、タグのタイルが並ぶ棚、ライセンスバッジ・モデル・長さ付きの最近の音の一覧" width="880">
</picture>

<details>
<summary><b>その他のスクリーンショット</b> · ライブラリ、音楽、効果音、モデル、詳細、音声</summary>
<br>

| | |
|---|---|
| <img src="../../site/public/product/app-library.webp" alt="Library: 種類のタブ、絞り込み用のボタン付き検索ボックス、音楽・効果音・音声がタグ、ライセンス、モデルとともに並ぶ 1 つのリスト、Low Tide を再生中の下部プレーヤー"> | <img src="../../site/public/product/app-music.webp" alt="Music ページ: モデル、歌詞のスイッチ、スタイル、テンポを備えた Create パネルの隣に、ライセンス、モデル、長さ付きの 7 曲。プレーヤーではメインテーマを再生中"> |
| **Library。** すべてのテイクを 1 つのリストに。プレーヤーは下部にあります。 | **Music。** Create パネルの隣に、作った曲が並びます。 |
| <img src="../../site/public/product/app-sfx.webp" alt="SFX ページ: 長さ、バリエーション、シード、ステップ、CFG を指定できるプロンプト欄の隣に、2 つのモデルで作った効果音 10 個がライセンスバッジと長さ付きで並ぶ"> | <img src="../../site/public/product/app-models.webp" alt="Models ページ: Fast、Balanced、Quality、Max の各パックが、効果音、音楽、音声のモデルを 1 つずつサイズとともに示している"> |
| **効果音。** 言葉で説明し、長さを決めて、生成するだけ。 | **モデル。** 4 つのパックから選ぶか、モデルを 1 つずつ選べます。 |
| <img src="../../site/public/product/app-details.webp" alt="Library の右側に表示された詳細パネル: Rain on tin roof の波形とトリムツール、そしてモデル、プロンプト、シード、ステップ、長さといった生成設定"> | <img src="../../site/public/product/app-voice-lab.webp" alt="Voice Lab: 5 つの声をカードと表で表示し、それぞれの種類、モデル、読み上げ回数を示している"> |
| **詳細。** 波形、編集、そして生成に使った正確な設定。 | **Voice Lab。** クローンした声も内蔵の声も、それぞれの読み上げ量とともに。 |
| <img src="../../site/public/product/app-voice-new.webp" alt="声の作成: クリップからクローン、モデル内蔵の声、声ファイルのインポートの 3 枚のカード"> | <img src="../../site/public/product/app-voice-clone.webp" alt="声のクローン: 最大 5 本のクリップをアップロードまたは録音するエリア、クリップのタイマー、名前・モデル・メモの入力欄"> |
| **新しい声。** クローンするか、内蔵の声を選ぶか、インポートするか。 | **クローン。** 1 人の話者のクリップを最大 5 本、録音またはアップロードで。 |

</details>

## ダウンロード

[ダウンロードページ](https://mirli.app/ja/download/)では、お使いのシステムに合うインストーラーを自動で選びます。直接ダウンロードすることもできます:

| プラットフォーム | インストーラー |
|---|---|
| **Windows** 10 / 11 (x64) | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/ja/download/) |
| **macOS**、Apple シリコン | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/ja/download/) |
| **macOS**、Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/ja/download/) |
| **Linux** x64 (glibc 2.35 以降) | [`Mirli_x.y.z_amd64.AppImage` または `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

インストーラーには必要なランタイムが含まれています。ビルドにはまだ署名がないため、初回起動時に確認を求められます ([詳しく](../../docs/DESKTOP.md#installation))。SFX を開き、素材、動作、空間を書いて生成してください。最初のモデルは選んだときにダウンロードされ、その前にライセンスが表示されます。

| ハードウェア | 目安 |
|---|---|
| NVIDIA GPU (Windows、Linux) | CUDA。検証済みのモデルなら数 GB の VRAM で足ります。MiniMax Music 3 は約 10 GB 必要です。 |
| AMD または Intel の GPU | `MIRLI_AUDIOCPP_BACKEND=vulkan` を設定しない限り CPU で動きます ([設定方法](../../docs/AUDIOCPP-BINARY.md#choose-a-backend))。検証済みモデルでの Vulkan の動作はまだ確認できていません。報告を歓迎します。 |
| Apple シリコン | Metal。 |
| 専用 GPU なし | 動きますが遅く、GPU なら数秒のクリップが CPU では数分かかります。 |

Docker とソースからの実行 (Linux arm64 を含む) は[ソースから実行](#ソースから実行)をご覧ください。

### プロンプトでインストール

Claude Code、Cursor、Codex に次を貼り付けてください:

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

このガイドはエージェントに対して、まず GPU と VRAM を確認すること、各モデルのサイズとライセンスをダウンロード前にあなたに見せること、非商用ライセンスにあなたの代わりに同意しないこと、そして最後に音を 1 つ生成して WAV の場所を伝えることを指示しています。

## エージェント向け

Mirli を起動してから、クライアントに追加します。

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

Cursor などの MCP クライアントでは `{ "type": "http", "url": "http://127.0.0.1:17494/mcp" }` を指定します。あとは「このゲームにドアを閉める音とコイン取得の音を追加して」「この 3 行を 2 人のキャラクターで読み上げて」「20 秒のロード画面用ループを作って」のように頼むだけです。エージェントは、サウンド、音声、マルチトラックのストーリー、開いているスタジオを扱う 27 のツールと、3 つのスキル `soundbox-sfx`、`soundbox-sound-pass`、`soundbox-voice-story` を使えます。全ツール、stdio ブリッジ、スキルについては [docs/MCP.md](../../docs/MCP.md) をご覧ください。

<img src="../../site/public/product/app-agents.webp" alt="Agents ページ: その日の呼び出し回数、MCP のアドレスとコピー用の Claude Code コマンド、接続済みの 3 つのエージェント" width="880">

## モデル

すべてのモデルはネイティブランタイムの [audio.cpp](../../docs/AUDIOCPP.md) で動くため、Python のセットアップは不要です。エンドツーエンドで検証済みで、最初から有効なモデル:

| モデル | 用途 | ライセンス | 商用利用 |
|---|---|---|---|
| **Stable Audio 3.0 SFX** | 効果音、フォーリー、環境音 | Stability AI Community | ⚠️ 売上 100 万ドル未満 |
| **Stable Audio 3.0 Small Music** | インスト曲、ループ | Stability AI Community | ⚠️ 売上 100 万ドル未満 |
| **ACE-Step 1.5 Turbo** | 歌詞付きの歌。延長、カバー、リペイント | MIT | ✅ 可 |
| **MiniMax Music 3** | 歌詞付きの歌、VRAM 約 10 GB | MiniMax-Music3 Community | ⚠️ 条件付き |

<details>
<summary><b>カタログにはさらに 63 モデル</b> · 音声合成 45、音楽 6、効果音 2、ステム分離 4、声質変換 5、文字起こし 1</summary>
<br>

| 種類 | 数 | 主なモデル |
|---|---|---|
| 音声合成 | 45 | Chatterbox、Fish Audio S2 Pro、IndexTTS 2、VibeVoice、Higgs Audio v3、Qwen3-TTS、CosyVoice 3、Kokoro など。参照クリップから声をクローンできるものもあります |
| 音楽 | 6 | ACE-Step 1.5 Base と XL、Stable Audio 3.0 Medium、HeartMuLa、MiniMax H3 |
| 効果音 | 2 | MiDashengLM-Gen、ControlFoley |
| ステム分離 | 4 | HTDemucs (4 ステムと 6 ステム)、BS-RoFormer、Mel-Band RoFormer |
| 声質変換 | 5 | RVC、Seed-VC (2 モデル)、MioCodec、MeanVC2 |
| 文字起こし | 1 | Qwen3-ASR |

VibeVoice 1.5B、MiDashengLM-Gen、HTDemucs 6 ステム、Chatterbox Turbo もエンドツーエンドで実行済みです。それ以外は、誰かから報告があるまで未検証と表示しています。2026 年 10 月に追加した 19 モデルには audio.cpp 0.9.2 以降が必要です (`mirli model install audiocpp` で最新版を取得できます)。

</details>

ライセンスを確認できなかったモデルは、非商用として扱います。これは要約であり、法的助言ではありません。モデルで作ったものを公開する前に、各ライセンスを読んでください。

## クラウドサービスとの比較

| | クラウド (ElevenLabs、Suno など) | Mirli |
|---|---|---|
| 動作環境 | サービス側の GPU | あなたのマシン |
| 費用 | サブスクリプションかクレジット | 電気代だけ |
| アカウント | 必要 | 不要 |
| モデル | 非公開、調整済み、品質が安定 | オープンウェイト。品質はモデル次第 |
| 生成物の権利 | サービスの利用規約 | 生成したモデルのライセンス (事前に表示) |
| オフライン | 不可 | 可能 (ウェイトのダウンロード後) |
| エージェント | HTTP API | HTTP API と MCP サーバー |
| ソース | 非公開 | MIT |

## ソースから実行

<details>
<summary><b>Node、Docker、HTTP API</b></summary>
<br>

Node 22.12 以降が必要です。Python も CUDA Toolkit も不要です。

```bash
git clone https://github.com/mirli-ai/soundbox
cd soundbox
npm install
npm run dev
```

これでポート 17494 にサーバーが、<http://localhost:5174> に UI が起動します。`npm run dev:mock` を使うと、GPU もサーバーもなしで UI を動かせます ([CONTRIBUTING.md](../../CONTRIBUTING.md) を参照)。

**Docker。** サーバーと Web UI が、audio.cpp のランタイムを含む 1 つのコンテナでヘッドレスに動きます。既定は CPU で、GPU を使うなら CUDA 用のオーバーライドを追加します。どちらも GHCR からビルド済みイメージを取得します (`:latest`、`:cuda`、または `:v0.4.0` や `:v0.4.0-cuda` のようなバージョン指定)。

```bash
docker compose up -d
docker compose -f docker-compose.yml -f docker-compose.cuda.yml up -d
```

チェックアウトからビルドする場合は、`-f docker-compose.build.yml` (CUDA なら `-f docker-compose.build-cuda.yml` も) と `--build` を追加してください。詳しくは [docs/INSTALL.md](../../docs/INSTALL-DOCKER.md) をご覧ください。

`MIRLI_API_TOKEN` を設定しない限り認証はありません。ポートは localhost のままにしておくか、トークンを設定して HTTPS で公開し、アクセスに使う名前を `MIRLI_ALLOWED_HOSTS` に設定してください。詳しくは [docs/INSTALL.md](../../docs/INSTALL-ACCESS.md#access-token) にあります。

**HTTP API。** アプリでできることはすべて、ポート 17494 から使えます:

```bash
curl -X POST http://127.0.0.1:17494/api/generate \
  -H 'Content-Type: application/json' \
  -d '{"model":"audiocpp-stable-audio-3-sfx","prompt":"heavy wooden door slamming in a stone corridor","duration_s":3}'
```

時間のかかるジョブは ID を返し、Server-Sent Events のストリームで進捗を追えます。全ルートは [docs/API.md](../../docs/API.md) にあります。

OpenAI のベース URL を設定できるものなら、Mirli を音声に使えます。`/v1/audio/speech` と `/v1/audio/transcriptions` 用に `http://127.0.0.1:17494/v1` を指定してください。[OpenAI 互換のルート](../../docs/API-OPENAI.md)をご覧ください。

ElevenLabs 向けに書かれたアプリは、ベース URL に `http://127.0.0.1:17494/elevenlabs` を指定すれば使えます。[ElevenLabs 互換のルート](../../docs/API-ELEVENLABS.md)をご覧ください。

</details>

## ドキュメント

| やりたいこと | 読むもの |
|---|---|
| 動かしたい、初回起動の問題を解決したい | [ソースから実行](../../docs/INSTALL.md) · [デスクトップ](../../docs/DESKTOP.md) · [トラブルシューティング](../../docs/INSTALL-TROUBLESHOOTING.md) |
| モデルがうまく応えるプロンプトを書きたい | [生成](../../docs/GENERATING.md) |
| 並べる、ミックスする、書き出す | [スタジオ](../../docs/STUDIO.md) · [ライブラリ](../../docs/LIBRARY.md) |
| エージェントやスクリプトから操作したい | [MCP](../../docs/MCP.md) · [HTTP API](../../docs/API.md) |
| モデルを追加・検証したい | [audio.cpp](../../docs/AUDIOCPP.md) · [コントリビュート](../../CONTRIBUTING.md) |
| 全体の構成を知りたい | [アーキテクチャ](../../docs/ARCHITECTURE.md) |

## よくある質問

**作ったものを販売できますか?** モデルによります。Stable Audio は売上 100 万ドル未満なら無料、ACE-Step 1.5 は MIT で、ライセンスが確認できないモデルは非商用と表示しています。各モデルの条件は、アプリ内のモデルカードに記載しています。

**GPU は必要ですか?** いいえ。ただし CPU での生成は遅くなります。目安は上のハードウェアの表をご覧ください。

**Mac で動きますか?** Apple シリコンと Intel 向けのインストーラーがあり、audio.cpp は Metal で動きます。

**アンインストールするには?** アプリと `~/.mirli` を削除してください。解約するアカウントはなく、アップロードされたものもありません。

## スターの推移

<a href="https://www.star-history.com/#mirli-ai/soundbox&Date">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date&theme=dark" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
   <img alt="mirli-ai/soundbox のスター数の推移グラフ" src="https://api.star-history.com/svg?repos=mirli-ai/soundbox&type=Date" />
 </picture>
</a>

## ライセンス

Mirli は [MIT](../../LICENSE) です。モデルのウェイトは違います ([詳細](../../MODEL-WEIGHTS.md))。各ウェイトには独自のライセンスがあり、生成した音声で何ができるかは、それを作ったモデルのライセンスで決まります。声をクローンするのは、使用の許可を得ている声だけにしてください。Mirli はあなたの指示でウェイトをダウンロードするだけで、再配布はしません。`site/public/` 以下のサンプル素材はサードパーティのモデルで生成したもので、その出所は [ASSETS.md](../../ASSETS.md) に記載しています。

Mirli の名前とロゴは商標であり、MIT ライセンスの対象外です。使い方は [TRADEMARK.md](../../TRADEMARK.md) にあります。要するに、Mirli について話すのは自由ですが、フォークには別の名前を付けてください。
