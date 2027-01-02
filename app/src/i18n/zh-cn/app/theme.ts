import type { themeText } from "../../en/app/theme";
import type { TranslationOf } from "../../messages";

const theme: TranslationOf<typeof themeText> = {
  title: "主题",
  description: "选择后立即生效。",
  mode: "模式",
  modes: {
    system: "跟随系统",
    light: "浅色",
    dark: "深色",
  },
  background: "背景",
  backgrounds: {
    smoke: "烟雾",
    liquid: "液体",
    gradient: "渐变",
    pixel: "像素",
    none: "无",
  },
  reactive: "随指针和播放内容而动",
};

export default theme;
