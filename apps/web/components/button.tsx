import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type Variant = "primary" | "secondary" | "dark";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-deep active:bg-primary-press",
  secondary: "bg-transparent text-ink border border-ink/25 hover:border-ink/60",
  dark: "bg-surface-dark text-on-dark hover:bg-surface-dark-elevated",
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-[15px] font-medium transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none";

type ButtonProps = {
  variant?: Variant;
  children: ReactNode;
  className?: string;
} & ComponentPropsWithoutRef<"button">;

export function Button({ variant = "primary", children, className = "", ...rest }: ButtonProps) {
  return (
    <button className={`${BASE} ${VARIANT_CLASSES[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

type LinkButtonProps = {
  variant?: Variant;
  children: ReactNode;
  href: string;
  className?: string;
} & Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "className">;

export function LinkButton({ variant = "primary", children, href, className = "", ...rest }: LinkButtonProps) {
  return (
    <Link href={href} className={`${BASE} ${VARIANT_CLASSES[variant]} ${className}`} {...rest}>
      {children}
    </Link>
  );
}
