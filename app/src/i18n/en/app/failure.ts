import { area } from "../../messages";

/** The card shown where something failed (components/failure-card.tsx). Its title and hint come from the server. */
export const failureText = area("failure", {
  /** The title when the error said nothing. */
  somethingWentWrong: "Something went wrong",
  /** Button. */
  retry: "Retry",
  /** Opens the raw error text. */
  details: "Details",
  /** Button: copies technical details to paste into a bug report. */
  copyDiagnostic: "Copy diagnostic",
  copyDiagnosticLabel: "Copy a diagnostic block for a bug report",
  /** Replaces "Copy diagnostic" for a moment after it is pressed. */
  copied: "Copied",
  dismiss: "Dismiss this failure (the sound was not made)",
});
