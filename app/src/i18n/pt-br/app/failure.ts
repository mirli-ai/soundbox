import type { failureText } from "../../en/app/failure";
import type { TranslationOf } from "../../messages";

const failure: TranslationOf<typeof failureText> = {
  somethingWentWrong: "Algo deu errado",
  retry: "Tentar de novo",
  details: "Detalhes",
  copyDiagnostic: "Copiar diagnóstico",
  copyDiagnosticLabel: "Copiar um bloco de diagnóstico para relatar o bug",
  copied: "Copiado",
  dismiss: "Dispensar esta falha (o som não foi criado)",
};

export default failure;
