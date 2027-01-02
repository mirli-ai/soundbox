import type { failureText } from "../../en/app/failure";
import type { TranslationOf } from "../../messages";

const failure: TranslationOf<typeof failureText> = {
  somethingWentWrong: "Etwas ist schiefgelaufen",
  retry: "Erneut versuchen",
  details: "Details",
  copyDiagnostic: "Diagnose kopieren",
  copyDiagnosticLabel: "Diagnosedaten für einen Fehlerbericht kopieren",
  copied: "Kopiert",
  dismiss: "Fehlermeldung ausblenden (der Sound wurde nicht erstellt)",
};

export default failure;
