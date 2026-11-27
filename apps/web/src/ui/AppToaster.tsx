import { Toaster } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      theme="dark"
      position="bottom-right"
      mobileOffset={{ bottom: 76 }}
      toastOptions={{
        style: {
          background: "var(--jc-surface)",
          color: "var(--jc-text)",
          border: "1px solid var(--jc-border)",
          borderRadius: "var(--jc-radius)",
          fontFamily: "var(--jc-font-body)",
          fontSize: "15px",
        },
      }}
    />
  );
}
