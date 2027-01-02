import type { failureText } from "../../en/app/failure";
import type { TranslationOf } from "../../messages";

const failure: TranslationOf<typeof failureText> = {
  somethingWentWrong: "Algo salió mal",
  retry: "Reintentar",
  details: "Detalles",
  copyDiagnostic: "Copiar diagnóstico",
  copyDiagnosticLabel: "Copiar un bloque de diagnóstico para informar de un error",
  copied: "Copiado",
  dismiss: "Descartar este error (el sonido no se creó)",
};

export default failure;
