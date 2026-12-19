const ASCII_CONTROL_CHARS = /[\x00-\x1f\x7f]/;

export function isSafeMarkdownHref(href: string): boolean {
  if (!href || ASCII_CONTROL_CHARS.test(href)) return false;
  if (href.startsWith("/")) {
    if (href.startsWith("//") || href.startsWith("/\\")) return false;
    try {
      const parsed = new URL(href, "https://same-origin.invalid");
      return parsed.origin === "https://same-origin.invalid" && !parsed.pathname.startsWith("//");
    } catch {
      return false;
    }
  }
  try {
    const parsed = new URL(href);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
