<div align="center">

# Mirli

**効果音、音楽、音声を自分のコンピューターで作れます。**

無料のオープンソースアプリです。アカウントもクレジットも不要で、オフラインでも動きます。

[インストール](#インストール) · [エージェント](#エージェントから使う) · [モデル](#モデル) · [ドキュメント](#ドキュメント) · [Web サイト](https://mirli.app/ja/) · [Patreon](https://patreon.com/soundboxai)

[![最新リリース](https://img.shields.io/github/v/release/mirli-ai/soundbox?label=release)](https://github.com/mirli-ai/soundbox/releases/latest)
[![MIT ライセンス](https://img.shields.io/badge/licence-MIT-2ea44f)](../../LICENSE)
[![Mirli MCP server](https://glama.ai/mcp/servers/mirli-ai/soundbox/badges/score.svg)](https://glama.ai/mcp/servers/mirli-ai/soundbox)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mirli-ai-soundbox-07cf9153/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mirli-ai-soundbox-07cf9153)

<img src="../../site/public/product/app-studio.webp" alt="Mirli のスタジオ。3 つの声が読む台本と、ナレーション、セリフ、音楽、環境音、効果音のタイムライン" width="880">

<sub>[English](../../README.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Português (Brasil)](README.pt-br.md) · [简体中文](README.zh-cn.md) · [Français](README.fr.md) · [العربية](README.ar.md) · **日本語** · [한국어](README.ko.md) · [Türkçe](README.tr.md) · [Bahasa Indonesia](README.id.md) · [Tiếng Việt](README.vi.md) · [Polski](README.pl.md)</sub>

</div>

## できること

- **効果音。** 素材、動き、空間を書くと、WAV ファイルができます。[聴いてみる](https://mirli.app/ja/sfx/)
- **音楽と歌。** スタイルからインストゥルメンタルを、歌詞から 1 曲まるごとの歌を作れます。延長、カバー、一部の作り直しもできます。[聴いてみる](https://mirli.app/ja/music/)
- **音声。** 音声合成モデルは 45 種類。短い録音から声をクローンしたり、生成中の[音声をストリーミング](../../docs/STREAMING.md)でゲームに送ったりできます。
- **スタジオ。** 声、音楽、環境音、効果音を 1 本のタイムラインに並べられます。エフェクトラック、MIDI、ピアノロール付きです。
- **オーディオブック。** 本を読み込み、登場人物ごとに声を割り当て、チャプター付きの MP3 や M4B に書き出せます。
- **ステム。** 曲をボーカル、ドラム、ベース、その他に分けられます。
- **エージェント。** Claude Code や Cursor などの MCP クライアントに、音作りと配置を任せられます。

作ったものはすべて自分のディスクに残り、ライブラリには音ごとのプロンプト、モデル、シードが記録されます。

**次のリリースで追加**（`main` には実装済み）：言葉で声を作る、シームレスなループ、Godot・Unity・Unreal 向けの書き出し、ミックスのマスタリング。

| | |
|---|---|
| <img src="../../site/public/product/app-sfx.webp" alt="SFX ページ。プロンプト欄と効果音の一覧"> | <img src="../../site/public/product/app-music.webp" alt="Music ページ。スタイル、歌詞、テンポと曲の一覧"> |
| 効果音 | 音楽 |
| <img src="../../site/public/product/app-audiobook-cast.webp" alt="オーディオブックの編集画面。章、話者付きの段落、配役"> | <img src="../../site/public/product/app-voice-design.webp" alt="言葉で説明した声と、選べる 3 つのテイク"> |
| オーディオブック | 言葉で声を作る（次のリリース） |

## インストール

| システム | ダウンロード |
|---|---|
| **Windows** 10 / 11 | [`Mirli_x.y.z_x64-setup.exe`](https://mirli.app/ja/download/) |
| **macOS**、Apple シリコン | [`Mirli_x.y.z_aarch64.dmg`](https://mirli.app/ja/download/) |
| **macOS**、Intel | [`Mirli_x.y.z_x64.dmg`](https://mirli.app/ja/download/) |
| **Linux** x64、glibc 2.35 以降 | [`.AppImage` または `.deb`](https://github.com/mirli-ai/soundbox/releases/latest) |

SFX を開き、音を説明して Generate を押します。最初のモデルは、選んでライセンスを確認したあとにダウンロードされます。

macOS 版は署名と公証済みです。Windows 版のインストーラーはまだ署名がないため、初回起動時に Windows の確認が出ます（[手順](../../docs/DESKTOP.md#installation)）。

NVIDIA のカードは CUDA、Apple シリコンは Metal を使います。AMD と Intel のカードは、[Vulkan を有効にする](../../docs/AUDIOCPP-BINARY.md#choose-a-backend)まで CPU で動きます。GPU がなくても使えますが、数秒で済むクリップに数分かかることがあります。

[Docker](../../docs/INSTALL-DOCKER.md) や[ソース](../../docs/INSTALL.md)からも実行できます。コーディングエージェントに次の文を貼り付けてもかまいません。

```text
Install Mirli on this machine and confirm it works, following
https://github.com/mirli-ai/soundbox/blob/main/docs/INSTALL-AGENT.md
```

## エージェントから使う

Mirli を起動し、Claude Code を接続します。

```bash
claude mcp add --transport http mirli http://127.0.0.1:17494/mcp
```

あとは「このゲームにドアが閉まる音とコインを取る音を付けて」や「この 3 行を 2 人の登場人物の声で読んで」のように頼むだけです。ほかのクライアント、すべてのツール、スキルは [MCP ガイド](../../docs/MCP.md)にあります。

[HTTP API](../../docs/API.md) もあり、音声合成と文字起こしには [OpenAI 互換のルート](../../docs/API-OPENAI.md)があります。

## モデル

どのモデルも [audio.cpp](../../docs/AUDIOCPP.md) で動くため、Python の準備は不要です。次の 4 つは最初から最後まで動作を確認済みで、標準で有効です。

| モデル | 用途 | 商用利用 |
|---|---|---|
| Stable Audio 3.0 SFX | 効果音、環境音 | 年間売上 100 万ドル未満 |
| Stable Audio 3.0 Small Music | インストゥルメンタル、ループ | 年間売上 100 万ドル未満 |
| ACE-Step 1.5 Turbo | 歌詞付きの歌 | 可（MIT） |
| MiniMax Music 3 | 歌詞付きの歌、VRAM 約 10 GB | 条件付き |

[カタログ](../../docs/AUDIOCPP-CATALOG.md)にはほかに 63 個あります。その多くは、動作の報告が届くまで未確認と表示されます。ライセンスはモデルごとに異なり、ダウンロードの前に表示されます。ライセンスがはっきりしないモデルは、非商用として扱います。

## ドキュメント

[はじめに](../../docs/GET-STARTED.md) · [プロンプトの書き方](../../docs/GENERATING.md) · [スタジオ](../../docs/STUDIO.md) · [オーディオブック](../../docs/AUDIOBOOKS.md) · [トラブルシューティング](../../docs/TROUBLESHOOTING.md) · [コントリビュート](../../CONTRIBUTING.md)

## ライセンス

Mirli は [MIT](../../LICENSE) ライセンスです。モデルは別で（[詳細](../../MODEL-WEIGHTS.md)）、作った音をどう使えるかは、その音を生成したモデルのライセンスで決まります。クローンするのは、使用許可のある声だけにしてください。

Mirli の旧名は Soundbox で、リポジトリはその名前のままです。Mirli の名称とロゴは[商標](../../TRADEMARK.md)です。
