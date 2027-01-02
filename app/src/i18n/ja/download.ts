import type { Messages } from "../en";

const download: Messages["download"] = {
  seo: {
    title: "Mirli を Windows・macOS・Linux 向けにダウンロード | Mirli",
    description:
      "Windows 10/11、macOS、Linux 向けの Mirli デスクトップアプリをダウンロード。無料、オープンソース、アカウント不要。モデルはアプリ内からダウンロードします。",
  },
  hero: {
    latest: "最新版",
    free: "無料・オープンソース",
    headline: ["ElevenLabs と Suno の", "無料オープンソース代替"],
    lede: "効果音、音楽、音声。",
    downloadMirli: "Mirli をダウンロード",
    oneInstaller: "インストーラー 1 つにすべて入り",
    everyPlatform: "全プラットフォーム",
    cloud: "GPU がない? Mirli Cloud",
  },
  star: "GitHub でスターする",
  installers: {
    label: "インストール",
    title: "プラットフォームを選ぶ",
    body: "必要なものがすべて入ったインストーラー 1 つです。モデルは初めて使うときにアプリからダウンロードされます。Mirli の旧名は Soundbox です。",
    yours: "お使いの環境",
    latestRelease: "最新リリース",
    windows:
      "インストーラーはまだ署名されていないため、Windows の警告が表示されることがあります。<b>詳細情報</b>、<b>実行</b> の順に選んでください。",
    mac:
      ".dmg を開き、アプリを<b>アプリケーション</b>フォルダにドラッグしてください。Apple の署名と公証を受けています。",
    linux:
      "Linux をお使いですか? <latest>最新リリース</latest>に AppImage と .deb があります。過去のビルドは<releases>リリースページ</releases>にあります。",
  },
  cloud: {
    soon: "近日公開",
    title: "グラフィックボードがない?",
    body: "Mirli Cloud なら、ブラウザやアプリからこちらでモデルを動かし、作った分だけお支払いいただけます。ウェイトリストに登録いただくと、公開時に一度だけメールでお知らせします。",
    cta: "ウェイトリストに登録",
  },
  proof: {
    label: "中身",
    title: "動いているところを見る",
    body: "アプリを 30 秒で紹介します。GitHub の数字はリアルタイムです。",
    video:
      "30 秒でわかる Mirli: プロンプトを入力し、効果音、音楽、音声を聴き、モデルを切り替える",
    stars: "GitHub スター",
    downloads: "インストーラーの総ダウンロード数",
    latestDownloads: "{version}: {count}",
    forks: "フォーク",
    inside: {
      app: "<title>デスクトップアプリ</title> <rest>とローカルサーバー。データはマシンの外に出ません。</rest>",
      engine: "<title>audio.cpp</title> <rest>ネイティブエンジン。Python のインストールは不要です。</rest>",
      mcp: "<title>MCP サーバー</title> <rest>Claude Code や Cursor も音を作れます。</rest>",
    },
  },
  outro: {
    title: "オープンに開発しています。",
    body: "コードを読み、Issue を立て、プルリクエストを送ってください。スターを付けると、次の人が見つけやすくなります。",
    issues: "Issue",
  },
  timeline: {
    label:
      "Mirli スタジオのタイムライン: 生成した効果音が 4 つのレーンに並んでいます。環境音のベッド、足音、ドアとガラスの衝撃音、そしてデザインしたライザー 2 つ。再生ヘッドがその上を進んでいきます。",
    window: "スタジオ: 生成した音をすべて並べて",
  },
  siteVideo: {
    fallback: "動画をダウンロード",
  },
};

export default download;
