import { AddExpertForm } from "@/components/manager/AddExpertForm";

export const metadata = { title: "Add expert" };

export default async function AddExpertPage({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  const { phone } = await searchParams;
  const continuing = typeof phone === "string" && phone.startsWith("+") ? phone : undefined;
  return (
    <div className="stack" style={{ gap: 24, maxWidth: 560 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">{continuing ? "Continue an expert's profile" : "Add an expert"}</h1>
        <p className="muted" style={{ margin: 0 }}>
          Sit with the expert and keep their phone nearby. We&apos;ll text them a code to read out to you.
        </p>
      </div>
      <section className="panel">
        <AddExpertForm continuingPhone={continuing} />
      </section>
    </div>
  );
}
