import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { CLOSE_WIDGET, type CloseWidgetMessage } from "../messages.ts";
import { acceptSession } from "../session.ts";

async function toggleWidget(tabId: number) {
  try {
    await browser.scripting.executeScript({
      target: { tabId },
      files: ["/content-scripts/widget-frame.js"],
    });
  } catch (error) {
    console.warn("Job Coast can't open on this page.", error);
  }
}

export default defineBackground(() => {
  browser.action.onClicked.addListener((tab) => {
    if (tab.id !== undefined) {
      void toggleWidget(tab.id);
    }
  });

  browser.runtime.onMessage.addListener(
    (message: CloseWidgetMessage, sender) => {
      if (message.type === CLOSE_WIDGET && sender.tab?.id !== undefined) {
        void toggleWidget(sender.tab.id);
      }
    },
  );

  browser.runtime.onMessageExternal.addListener(
    (message: unknown, sender, sendResponse) => {
      void acceptSession(message, sender.origin).then((connected) =>
        sendResponse({ connected }),
      );
      return true;
    },
  );
});
