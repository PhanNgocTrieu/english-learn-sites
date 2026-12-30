import type { Metadata } from "next";
import { DevUserSwitcher } from "@/components/dev-user-switcher";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { SkipLink } from "@/components/skip-link";
import { requireAdminPage } from "@/lib/current-user";

export const metadata: Metadata = { title: { default: "Quản trị", template: "%s | Quản trị" } };

const items: NavItem[] = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin/content", label: "Nội dung" },
  { href: "/admin/import", label: "Nhập file" },
  { href: "/admin/forms", label: "Đề thi" },
  { href: "/admin/reports", label: "Báo lỗi" },
  { href: "/", label: "Xem trang người học" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const current = await requireAdminPage();
  return (
    <>
      <SkipLink />
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
          <p className="font-semibold">Quản trị nội dung</p>
          <nav aria-label="Quản trị" className="order-last basis-full sm:order-none sm:flex-1 sm:basis-auto">
            <NavLinks
              items={items}
              className="flex flex-wrap gap-1 [&>li]:flex-none"
              linkClassName="flex min-h-11 items-center rounded-md px-3"
            />
          </nav>
          <DevUserSwitcher current={current} />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8 outline-none">
        {children}
      </main>
    </>
  );
}
