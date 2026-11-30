import type { PageSnapshot } from "./page.ts";

export const CLOSE_WIDGET = "close-widget";
export const TOGGLE_WIDGET = "toggle-widget";
export const READ_PAGE = "read-page";

export interface CloseWidgetMessage {
  type: typeof CLOSE_WIDGET;
}

export interface ToggleWidgetMessage {
  type: typeof TOGGLE_WIDGET;
}

export interface ReadPageMessage {
  type: typeof READ_PAGE;
}

export type WidgetMessage =
  | CloseWidgetMessage
  | ToggleWidgetMessage
  | ReadPageMessage;

export type ReadPageReply = PageSnapshot | undefined;
