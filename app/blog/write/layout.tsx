import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Writing Desk | Sharmila's day",
  robots: { index: false, follow: false },
};

export default function BlogWriteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
