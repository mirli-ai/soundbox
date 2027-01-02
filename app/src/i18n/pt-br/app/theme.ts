import type { themeText } from "../../en/app/theme";
import type { TranslationOf } from "../../messages";

const theme: TranslationOf<typeof themeText> = {
  title: "Tema",
  description: "As mudanças são aplicadas assim que você escolhe.",
  mode: "Modo",
  modes: {
    system: "Sistema",
    light: "Claro",
    dark: "Escuro",
  },
  background: "Fundo",
  backgrounds: {
    smoke: "Fumaça",
    liquid: "Líquido",
    gradient: "Gradiente",
    pixel: "Pixel",
    none: "Nenhum",
  },
  reactive: "Reage ao cursor e ao som",
};

export default theme;
