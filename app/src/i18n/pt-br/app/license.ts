import type { licenseText } from "../../en/app/license";
import type { TranslationOf } from "../../messages";

const license: TranslationOf<typeof licenseText> = {
  yes: { label: "Uso comercial permitido", short: "Comercial OK" },
  conditional: { label: "Uso comercial: há condições", short: "Condicional" },
  no: { label: "Apenas uso não comercial", short: "Não comercial" },
  conditionalAbout: "O uso comercial é permitido se você cumprir as condições da licença.",
  read: "Ler a licença",
};

export default license;
