"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./ui/icon";

export type NavItem = { href: string; label: string; icon?: IconName; /** Các đường dẫn khác cũng thuộc mục này. */ also?: string[] };

export function NavLinks({ items, className, linkClassName }: { items: NavItem[]; className: string; linkClassName: string }) {
  const pathname = usePathname();
  return (
    <ul className={className}>
      {items.map(({ href, label, icon, also = [] }) => {
        const root = href === "/" || href === "/admin";
        const active = pathname === href || [...(root ? [] : [href]), ...also].some((path) => `${pathname}/`.startsWith(`${path}/`));
        return (
          <li key={href} className="flex-1">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`${linkClassName} ${active ? "bg-accent-soft font-semibold text-accent-strong" : "text-muted hover:text-ink"}`}
            >
              {icon && <Icon name={icon} />}
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
