import type { licenseText } from "../../en/app/license";
import type { TranslationOf } from "../../messages";

const license: TranslationOf<typeof licenseText> = {
  yes: { label: "Uso comercial permitido", short: "Uso comercial" },
  conditional: { label: "Uso comercial con condiciones", short: "Con condiciones" },
  no: { label: "Solo uso no comercial", short: "No comercial" },
  conditionalAbout: "Puedes darle uso comercial si cumples las condiciones de la licencia.",
  read: "Leer la licencia",
};

export default license;
