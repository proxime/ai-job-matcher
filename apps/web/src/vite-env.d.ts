interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_USER_POOL_ID: string;
  readonly VITE_USER_POOL_CLIENT_ID: string;
}

declare const chrome:
  | {
      runtime?: {
        sendMessage: (extensionId: string, message: unknown) => Promise<unknown>;
      };
    }
  | undefined;
