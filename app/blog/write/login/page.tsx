import { redirect } from "next/navigation";

export default function AuthorLoginRedirectPage() {
  redirect("/blog/write");
}
