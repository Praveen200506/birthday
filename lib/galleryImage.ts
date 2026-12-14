/** Match the public Storage remote pattern in next.config.ts. */
export function needsUnoptimizedImage(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return false;
  try {
    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    if (!configured) return true;
    const url = new URL(src);
    return !(url.protocol === "https:" && url.hostname === new URL(configured).hostname && url.pathname.startsWith("/storage/v1/object/public/"));
  } catch {
    return true;
  }
}
