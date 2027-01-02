import type { themeText } from "../../en/app/theme";
import type { TranslationOf } from "../../messages";

const theme: TranslationOf<typeof themeText> = {
  title: "Tema",
  description: "Los cambios se aplican al elegirlos.",
  mode: "Modo",
  modes: {
    system: "Sistema",
    light: "Claro",
    dark: "Oscuro",
  },
  background: "Fondo",
  backgrounds: {
    smoke: "Humo",
    liquid: "Líquido",
    gradient: "Degradado",
    pixel: "Píxel",
    none: "Ninguno",
  },
  reactive: "Se mueve con el puntero y el sonido",
};

export default theme;
