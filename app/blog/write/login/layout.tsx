import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Author Sign In | Sharmila's day",
  robots: { index: false, follow: false },
};

export default function BlogWriteLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
