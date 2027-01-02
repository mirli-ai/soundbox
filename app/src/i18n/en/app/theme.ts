import { area } from "../../messages";

/** The Theme dialog. The website shows it too, so it is an area of its own. */
export const themeText = area("theme", {
  title: "Theme",
  description: "Changes apply as you pick them.",
  /** Heading over System / Light / Dark. */
  mode: "Mode",
  modes: {
    /** Follow the computer's own setting. */
    system: "System",
    light: "Light",
    dark: "Dark",
  },
  /** Heading over the moving pictures behind the panels. */
  background: "Background",
  /** The styles of background. `none` is a plain colour. */
  backgrounds: {
    smoke: "Smoke",
    liquid: "Liquid",
    gradient: "Gradient",
    pixel: "Pixel",
    none: "None",
  },
  /** Switch: whether the background reacts. */
  reactive: "Moves with the pointer and sound",
});
