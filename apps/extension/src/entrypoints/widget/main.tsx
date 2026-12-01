import "../../zod-config.ts";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import "@jm/tokens/tokens.css";
import "../../widget.css";
import { CLOSE_WIDGET, type CloseWidgetMessage } from "../../messages.ts";
import { WidgetApp } from "../../widget/WidgetApp.tsx";

const closeWidget = () => {
  const message: CloseWidgetMessage = { type: CLOSE_WIDGET };
  void browser.runtime.sendMessage(message);
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WidgetApp onClose={closeWidget} />
  </StrictMode>,
);
