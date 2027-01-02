/** Strings for the feature pages (site/src/features/). */
export default {
  shared: {
    next: "次のバージョンで登場",
    notYet: "現在のダウンロード版にはまだ入っていません。",
    guide: "ガイドを読む",
    questions: "よくある質問",
    more: "関連ページ",
    loading: "読み込み中",
    failed: "音声を読み込めませんでした。もう一度お試しください。",
  },
  voiceDesign: {
    link: "声を言葉で作る",
    seo: {
      title: "AI ボイスデザイン: 声を言葉で説明して聴く | Mirli",
      description:
        "どんな声がほしいかを書くと、合いそうな声が 3 つ聴けます。気に入った声は Mirli のどこでも使えます。無料、オープンソース、自分のパソコンで動きます。",
    },
    title: "声を言葉で作る",
    lede: "どんな声がほしいかを書いてください。Mirli が 3 つの違う声で 1 文を読むので、気に入った声を残せます。",
    demo: "お願いした 5 つの声",
    takes: "1 つの説明から 3 テイク",
    take: "テイク {n}",
    note: "どれも VoxCPM2 の実際のテイクです。説明ごとに 3 つから 1 つを選び、音量をそろえました。",
    steps: {
      title: "作り方",
      items: [
        "Voice Lab で Describe を開き、年齢、声の高さ、話す速さ、雰囲気を書きます。",
        "3 つのテイクを聴きます。合う声がなければ、言葉を変えてもう一度試します。",
        "気に入った声に名前を付けて保存します。Mirli で声を選ぶ場面なら、どこでも使えます。",
      ],
    },
    questions: [
      {
        question: "どのモデルでできますか？",
        answer:
          "動作を確かめたのは VoxCPM2 です。30 言語を話し、作った声のまま読み続けます。Qwen3 TTS VoiceDesign は 10 言語に対応し、Irodori の VoiceDesign モデルは日本語用です。",
      },
      {
        question: "販売する作品に使えますか？",
        answer: "VoxCPM2 なら使えます。商用利用を認める Apache 2.0 です。ほかのモデルにはそれぞれの条件があり、各モデルのページに載せています。",
      },
      {
        question: "コーディングエージェントでもできますか？",
        answer: "できます。MCP では mirli.design_voice ツール、自分でコードを書くなら POST /api/voices/design を使います。",
      },
    ],
    links: { voices: "内蔵の声を聴く" },
  },
  loops: {
    link: "継ぎ目のないループ",
    seo: {
      title: "効果音と環境音の継ぎ目のないループ | Mirli",
      description:
        "雨、エンジン、部屋の音を、途切れずに繰り返せます。ループと普通のテイクを聴き比べて、自分のパソコンで無料で作れます。",
    },
    title: "途切れないループ",
    lede: "雨、エンジン、隣の部屋の暖炉。Loop をオンにすると音の終わりが始まりにつながるので、必要なだけ流し続けられます。",
    demo: {
      sound: "音",
      setting: "ループの設定",
      on: "Loop オン",
      off: "Loop オフ",
    },
    sounds: {
      campfire: "たき火",
      engine: "機関室",
      rain: "雨",
      cave: "洞窟",
    },
    note: "どちらも同じプロンプトで、どちらも繰り返し再生です。Loop がオフだと、音が消えてまた始まるのがわかります。",
    steps: {
      title: "作り方",
      items: [
        "SFX タブを開き、風や機械のように続く音を説明します。",
        "長さを 2 秒以上にして、Loop をクリックします。",
        "生成したら、プレーヤーの Repeat this sound をクリックして繰り返しを聴きます。",
      ],
    },
    questions: [
      {
        question: "ゲームエンジンでもループしますか？",
        answer:
          "WAV ファイルにループポイントが入っているので、それを読むエンジンなら読み込んだ時点でループします。Godot 4 では、インポートの Loop Mode を Detect From WAV のままにしてください。",
      },
      {
        question: "頼んだ長さと違うのはなぜですか？",
        answer: "終わりと始まりが一番よくつながる場所を Mirli が探すので、少し短くなったり長くなったりします。ここでは 8 秒の雨を頼んで 7 秒になりました。",
      },
      {
        question: "手元の音をループにできますか？",
        answer: "できます。波形をドラッグして Set loop をクリックすると、繰り返す部分に印が付きます。印を付けるだけで、つなぎ目はなめらかになりません。",
      },
    ],
    links: { sfx: "効果音を見る", library: "無料のサウンドライブラリ" },
  },
};
