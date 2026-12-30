import { notFound } from "next/navigation";
import { UiSamples } from "./samples";

/** Trang xem thử giao diện, chỉ có khi phát triển. */
export default function UiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiSamples />;
}
