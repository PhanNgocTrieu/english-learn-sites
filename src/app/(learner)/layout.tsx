import { eq } from "drizzle-orm";
import Link from "next/link";
import { DevUserSwitcher } from "@/components/dev-user-switcher";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { SkipLink } from "@/components/skip-link";
import { getDb } from "@/db/client";
import { exams } from "@/db/schema";
import { getCurrentUser } from "@/lib/current-user";

const items: NavItem[] = [
  { href: "/", label: "Học", icon: "learn", also: ["/goal"] },
  { href: "/practice", label: "Luyện đề", icon: "practice", also: ["/mock", "/attempts"] },
  { href: "/review", label: "Ôn tập", icon: "review" },
  { href: "/progress", label: "Tiến độ", icon: "progress" },
];

export default async function LearnerLayout({ children }: { children: React.ReactNode }) {
  const current = await getCurrentUser();
  const enabledExams = await getDb().select().from(exams).where(eq(exams.enabled, true));

  return (
    <div className="pb-24 md:grid md:min-h-dvh md:grid-cols-[14rem_1fr] md:pb-0">
      <SkipLink />
      <div className="border-line px-4 pt-4 md:border-r md:px-5 md:py-8">
        <Link href="/" className="inline-flex min-h-11 items-center text-lg font-semibold text-accent md:text-base">
          Luyện TOEIC Reading
        </Link>
        <nav
          aria-label="Chính"
          className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] md:static md:mt-6 md:border-0 md:pb-0"
        >
          <NavLinks
            items={items}
            className="flex gap-1 p-1.5 md:flex-col md:p-0"
            linkClassName="flex min-h-13 flex-col items-center justify-center rounded-md text-xs md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-base"
          />
        </nav>
      </div>
      <div className="mx-auto flex w-full max-w-5xl flex-col px-4 py-6 md:px-10 md:py-8">
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <footer className="mt-16 border-t border-line pt-4 text-sm text-muted">
          {enabledExams.map((exam) => (
            <p key={exam.id}>{exam.disclaimer}</p>
          ))}
          {current && <DevUserSwitcher current={current} />}
        </footer>
      </div>
    </div>
  );
}
