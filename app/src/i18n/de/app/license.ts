import type { licenseText } from "../../en/app/license";
import type { TranslationOf } from "../../messages";

const license: TranslationOf<typeof licenseText> = {
  yes: { label: "Kommerziell OK", short: "Kommerziell OK" },
  conditional: { label: "Kommerziell: mit Bedingungen", short: "Bedingt" },
  no: { label: "Nur nicht kommerziell", short: "Nicht kommerziell" },
  conditionalAbout: "Kommerzielle Nutzung ist erlaubt, wenn du die Bedingungen der Lizenz erfüllst.",
  read: "Lizenz lesen",
};

export default license;
