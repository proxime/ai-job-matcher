import { browser } from "wxt/browser";
import { createIframeUi } from "wxt/utils/content-script-ui/iframe";
import { defineContentScript } from "wxt/utils/define-content-script";
import {
  READ_PAGE,
  TOGGLE_WIDGET,
  type WidgetMessage,
} from "../messages.ts";
import { readPage } from "../page.ts";

const WIDGET_ID = "job-coast-widget";
const PAGE_SETTLE_MS = 1000;

const pageOf = (url: URL) => url.origin + url.pathname + url.search;

const wrapperStyle = {
  position: "fixed",
  right: "16px",
  bottom: "16px",
  zIndex: "2147483647",
};

const frameStyle = {
  display: "block",
  width: "360px",
  maxWidth: "calc(100vw - 32px)",
  height: "460px",
  maxHeight: "calc(100vh - 32px)",
  border: "1px solid #4A3585",
  borderRadius: "14px",
  boxShadow: "0 16px 48px rgba(12, 7, 32, 0.55)",
  colorScheme: "dark",
};

export default defineContentScript({
  registration: "runtime",
  main(context) {
    const widget = createIframeUi(context, {
      page: "/widget.html",
      position: "inline",
      anchor: "body",
      onMount(wrapper, iframe) {
        wrapper.id = WIDGET_ID;
        iframe.title = "Job Coast";
        Object.assign(wrapper.style, wrapperStyle);
        Object.assign(iframe.style, frameStyle);
      },
    });

    const answer = (
      message: WidgetMessage,
      _sender: unknown,
      sendResponse: (response: unknown) => void,
    ) => {
      if (message.type === READ_PAGE) {
        sendResponse(readPage());
      }
      if (message.type === TOGGLE_WIDGET) {
        if (widget.wrapper.isConnected) {
          widget.remove();
        } else {
          widget.mount();
        }
        sendResponse(true);
      }
    };

    browser.runtime.onMessage.addListener(answer);
    context.onInvalidated(() =>
      browser.runtime.onMessage.removeListener(answer),
    );

    let reload: number | undefined;
    context.addEventListener(
      window,
      "wxt:locationchange",
      ({ newUrl, oldUrl }) => {
        if (pageOf(newUrl) === pageOf(oldUrl)) {
          return;
        }
        clearTimeout(reload);
        reload = context.setTimeout(() => {
          if (widget.wrapper.isConnected) {
            widget.remove();
            widget.mount();
          }
        }, PAGE_SETTLE_MS);
      },
    );

    widget.mount();
  },
});
