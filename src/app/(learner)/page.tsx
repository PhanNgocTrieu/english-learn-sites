import { PageHeader } from "@/components/page-header";
import { ButtonLink } from "@/components/ui/button";

export default function HomePage() {
  return (
    <>
      <PageHeader title="Hôm nay học gì?">Bắt đầu với Part 5: chọn từ đúng để hoàn thành câu.</PageHeader>
      <ButtonLink href="/practice">Luyện Part 5</ButtonLink>
    </>
  );
}
