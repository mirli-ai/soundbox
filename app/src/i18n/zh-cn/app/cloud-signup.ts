import type { cloudSignupText } from "../../en/app/cloud-signup";
import type { TranslationOf } from "../../messages";

const cloudSignup: TranslationOf<typeof cloudSignupText> = {
  title: "Mirli Cloud",
  description:
    "Mirli 的全部功能，无需显卡。用我们的 GPU 制作音效、音乐和声音，只为你生成的内容付费。目前尚未开放。",
  email: "邮箱",
  emailPlaceholder: "you@example.com",
  join: "加入候补名单",
  note: "开放时只发一封邮件，不会再发别的。点击邮件中的链接即可退出名单。",
  joined: "<b>你已加入候补名单。</b>Mirli Cloud 开放时，我们会给 {email} 发一封邮件，仅此一封。",
  anotherAddress: "换一个邮箱",
  surveyIntro: "<b>你已加入候补名单。</b>还有四个小问题，都可以不答。",
  skip: "跳过",
  send: "发送",
  survey: {
    use: {
      label: "你想制作什么？",
      options: { music: "音乐", voice: "声音", sfx: "音效", mix: "都有" },
    },
    made_for: {
      label: "用在哪里？",
      options: {
        videos: "视频",
        games: "游戏",
        podcasts: "播客",
        music: "音乐",
        other: "其他",
      },
    },
    gpu: {
      label: "你有能运行 AI 的显卡吗？",
      options: { yes: "有", no: "没有", unsure: "不确定" },
    },
    heard: {
      label: "你是从哪里知道 Mirli 的？",
      options: {
        search: "搜索",
        social: "YouTube 或社交媒体",
        github: "GitHub",
        friend: "朋友",
        other: "其他",
      },
    },
  },
};

export default cloudSignup;
