import { createIframeUi } from "wxt/utils/content-script-ui/iframe";
import { defineContentScript } from "wxt/utils/define-content-script";

const WIDGET_ID = "job-coast-widget";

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
    const openWidget = document.getElementById(WIDGET_ID);
    if (openWidget) {
      openWidget.remove();
      return;
    }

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
    widget.mount();
  },
});
