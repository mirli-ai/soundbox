// First, before anything that reads persisted state: see legacy-storage.ts.
import "./lib/legacy-storage.ts";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App.tsx";
import { startLanguage } from "./i18n/app.ts";
import "./index.css";

void startLanguage().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
