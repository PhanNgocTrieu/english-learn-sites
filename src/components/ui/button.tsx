import Link from "next/link";
import type { ComponentProps } from "react";

const base =
  "inline-flex min-h-11 items-center justify-center rounded-md px-5 py-2 text-center font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";

const variants = {
  primary: "bg-accent text-white hover:bg-accent-strong",
  secondary: "border border-control bg-page text-ink hover:bg-surface",
  danger: "bg-wrong text-white hover:brightness-90",
};

type Variant = { variant?: keyof typeof variants };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & Variant) {
  return <button type={type} className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & Variant) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}
