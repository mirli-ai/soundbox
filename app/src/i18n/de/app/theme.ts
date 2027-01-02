import type { themeText } from "../../en/app/theme";
import type { TranslationOf } from "../../messages";

const theme: TranslationOf<typeof themeText> = {
  title: "Design",
  description: "Änderungen gelten sofort bei der Auswahl.",
  mode: "Modus",
  modes: {
    system: "System",
    light: "Hell",
    dark: "Dunkel",
  },
  background: "Hintergrund",
  backgrounds: {
    smoke: "Rauch",
    liquid: "Flüssig",
    gradient: "Verlauf",
    pixel: "Pixel",
    none: "Keiner",
  },
  reactive: "Bewegt sich mit Mauszeiger und Sound",
};

export default theme;
