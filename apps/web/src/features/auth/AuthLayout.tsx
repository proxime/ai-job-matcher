import clsx from "clsx";
import type { ReactNode } from "react";
import { glow } from "../../ui/styles.ts";

interface AuthLayoutProps {
  title: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthLayout({ title, children, footer }: AuthLayoutProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12 text-[17px]">
      <title>{`${title} – Job Coast`}</title>

      <div className="flex w-full max-w-115 flex-col gap-7">
        <div className="text-center">
          <p className="font-display text-[40px] italic">
            <span className="text-jc-pink">JOB</span>{" "}
            <span className="text-jc-teal">COAST</span>
          </p>
          <p className="mt-2.5 text-jc-text-body">
            Paste a job offer, see if it is worth your time, keep every
            contract in one place.
          </p>
        </div>

        <div className={clsx(glow.pink, "flex flex-col gap-4.5 p-8")}>
          <h1 className="text-2xl font-bold">{title}</h1>
          {children}
        </div>

        <p className="text-center text-jc-text-muted">{footer}</p>
      </div>
    </main>
  );
}
