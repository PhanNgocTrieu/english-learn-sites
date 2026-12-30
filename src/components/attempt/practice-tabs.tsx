import { NavLinks } from "@/components/nav-links";

const items = [
  { href: "/practice", label: "Luyện từng phần" },
  { href: "/mock", label: "Thi thử" },
];

export function PracticeTabs() {
  return (
    <nav aria-label="Cách luyện" className="mb-8">
      <NavLinks
        items={items}
        className="flex gap-1 [&>li]:flex-none"
        linkClassName="flex min-h-11 items-center rounded-md px-4"
      />
    </nav>
  );
}
