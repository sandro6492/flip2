import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminNav } from "./nav";

/**
 * Admin area — guarded twice: edge middleware checks the JWT role, and this
 * server layout verifies again before rendering anything.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/");

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[220px_1fr]">
      <AdminNav />
      <section className="min-w-0">{children}</section>
    </div>
  );
}
