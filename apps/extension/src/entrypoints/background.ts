import "../zod-config.ts";
import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import {
  CLOSE_WIDGET,
  READ_PAGE,
  TOGGLE_WIDGET,
  type ReadPageMessage,
  type ToggleWidgetMessage,
  type WidgetMessage,
} from "../messages.ts";
import { acceptSession } from "../session.ts";

const topFrame = { frameId: 0 };

async function openWidget(tabId: number) {
  try {
    await browser.scripting.executeScript({
      target: { tabId },
      files: ["/content-scripts/widget-frame.js"],
    });
  } catch (error) {
    console.warn("Job Coast can't open on this page.", error);
  }
}

async function toggleWidget(tabId: number) {
  const request: ToggleWidgetMessage = { type: TOGGLE_WIDGET };
  try {
    await browser.tabs.sendMessage(tabId, request, topFrame);
  } catch {
    await openWidget(tabId);
  }
}

async function readPageOf(tabId: number) {
  const request: ReadPageMessage = { type: READ_PAGE };
  try {
    return await browser.tabs.sendMessage(tabId, request, topFrame);
  } catch {
    return undefined;
  }
}

export default defineBackground(() => {
  browser.action.onClicked.addListener((tab) => {
    if (tab.id !== undefined) {
      void toggleWidget(tab.id);
    }
  });

  browser.runtime.onMessage.addListener(
    (message: WidgetMessage, sender, sendResponse) => {
      const tabId = sender.tab?.id;
      if (tabId === undefined) {
        return;
      }
      if (message.type === CLOSE_WIDGET) {
        void toggleWidget(tabId);
        return;
      }
      if (message.type === READ_PAGE) {
        void readPageOf(tabId).then(sendResponse);
        return true;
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
