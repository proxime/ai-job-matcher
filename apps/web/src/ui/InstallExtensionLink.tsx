import clsx from "clsx";
import { Link } from "react-router";

const variantClass = {
  primary: "btn-primary",
  teal: "btn-teal",
};

interface InstallExtensionLinkProps {
  label?: string;
  variant?: keyof typeof variantClass;
  className?: string;
}

export function InstallExtensionLink({
  label = "Install the extension",
  variant = "teal",
  className,
}: InstallExtensionLinkProps) {
  return (
    <Link to="/extension" className={clsx(variantClass[variant], className)}>
      {label}
    </Link>
  );
}
