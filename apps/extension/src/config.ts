export const appUrl: string = import.meta.env.WXT_APP_URL;

export const appLink = (path: string) => new URL(path, appUrl).href;
