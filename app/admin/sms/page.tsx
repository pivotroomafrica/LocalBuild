import { TestSmsForm } from "@/components/admin/TestSmsForm";
import { isSmsConfigured } from "@/lib/sms/smsEthiopia";
import { getOAuthProviders } from "@/lib/auth/providers";

export const metadata = { title: "Text messages" };

/** Admin: check SMS Ethiopia (used for phone sign-in codes). */
export default async function AdminSmsPage() {
  const configured = isSmsConfigured();
  const hookSecret = Boolean(process.env.SEND_SMS_HOOK_SECRET);
  const { phone } = await getOAuthProviders();
  const rows: [string, boolean][] = [
    ["SMSEthiopia API key saved in cPanel", configured],
    ["Supabase hook secret saved in cPanel", hookSecret],
    ["Phone sign-in switched on in Supabase", phone],
  ];

  return (
    <div className="stack" style={{ gap: 24 }}>
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="ws-h1">Text messages</h1>
        <p className="muted" style={{ margin: 0 }}>
          Phone sign-in codes are sent through SMSEthiopia. On its free test package, only numbers verified in the SMSEthiopia dashboard receive texts.
        </p>
      </div>
      <section className="panel stack" style={{ gap: 10 }}>
        {rows.map(([label, on]) => (
          <p key={label} style={{ margin: 0, display: "flex", gap: 8, alignItems: "center" }}>
            <span className="ms" aria-hidden="true" style={{ color: on ? "var(--color-success)" : "var(--pr-slate)" }}>
              {on ? "check_circle" : "radio_button_unchecked"}
            </span>
            {label}
            <span className="sr-only">{on ? "(done)" : "(not yet)"}</span>
          </p>
        ))}
      </section>
      <section className="panel stack" style={{ gap: 12 }}>
        <h2 className="ws-h2">Test</h2>
        <TestSmsForm />
      </section>
    </div>
  );
}
