import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import "@jm/tokens/tokens.css";
import "../../widget.css";
import { CLOSE_WIDGET, type CloseWidgetMessage } from "../../messages.ts";
import { WidgetPreview } from "../../widget/WidgetPreview.tsx";

const closeWidget = () => {
  const message: CloseWidgetMessage = { type: CLOSE_WIDGET };
  void browser.runtime.sendMessage(message);
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WidgetPreview onClose={closeWidget} />
  </StrictMode>,
);
