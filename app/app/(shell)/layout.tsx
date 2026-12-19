import { AppShell } from "@/components/app/AppShell";
import { requireOrg } from "@/lib/org/context";

export default async function CompanyAppLayout({ children }: { children: React.ReactNode }) {
  const context = await requireOrg();
  return <AppShell context={context}>{children}</AppShell>;
}
