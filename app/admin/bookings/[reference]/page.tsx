import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAdminBookingDetail } from "@/lib/booking/data";
import { getAdminPerson } from "@/lib/admin/people";
import { ContactCard } from "@/components/admin/ContactCard";
import { BookingStatusPill, PaymentStatusPill } from "@/components/session/StatusPill";
import { AdminReleaseButton } from "@/components/admin/AdminReleaseButton";
import { AdminRetryJobButton } from "@/components/admin/AdminRetryJobButton";
import { AdminBackfillIntegrationsButton } from "@/components/admin/AdminBackfillIntegrationsButton";
import { AdminRescheduleButton } from "@/components/admin/AdminRescheduleButton";
import { AdminCancelBookingButton } from "@/components/admin/AdminCancelBookingButton";
import { SESSION_FORMAT_LABELS, type BookingStatus, type SessionFormat } from "@/types/booking";
import type { PaymentStatus } from "@/types/payment";
import { INTEGRATION_JOB_TYPE_LABELS, INTEGRATION_JOB_STATUS_LABELS } from "@/types/notifications";
import { formatVatRate } from "@/lib/pricing/platform";

export default async function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const supabase = await createClient();

  const detail = await getAdminBookingDetail(supabase, reference);
  if (!detail) notFound();

  const { booking, intake, customerName, expertName, expertSlug, payments, integrationJobs, rescheduleHistory, cancellation, pendingChangeRequest } =
    detail;
  const { data: expertOwner } = await supabase
    .from("expert_profiles")
    .select("user_id")
    .eq("id", booking.expert_profile_id)
    .maybeSingle();
  const [customer, expert] = await Promise.all([
    getAdminPerson(supabase, booking.customer_id),
    expertOwner ? getAdminPerson(supabase, expertOwner.user_id) : Promise.resolve(null),
  ]);
  // An expert enrolled by an account manager (075): no online sessions,
  // and our team phones them to arrange the venue and time.
  const { data: managedLink } = expertOwner
    ? await supabase.from("managed_experts").select("manager_id").eq("expert_user_id", expertOwner.user_id).maybeSingle()
    : { data: null };
  const manager = managedLink ? await getAdminPerson(supabase, managedLink.manager_id) : null;
  const formatMoney = (value: number | string) => `${Number(value).toLocaleString()} ${booking.currency}`;
  const calendarStatusLabel: Record<string, string> = {
    not_synced: "Not synced",
    pending: "Pending",
    synced: "Synced",
    failed: "Failed",
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/admin/bookings" className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
          &larr; Back to bookings
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.03em] text-[var(--color-text)] sm:text-[32px]">{booking.booking_reference}</h1>
          <BookingStatusPill status={booking.booking_status as BookingStatus} />
          {booking.booking_status === "held" || booking.booking_status === "awaiting_payment" ? (
            <AdminReleaseButton bookingId={booking.id} bookingReference={booking.booking_reference} />
          ) : null}
          {booking.booking_status === "confirmed" ? (
            <>
              <AdminRescheduleButton
                bookingId={booking.id}
                bookingReference={booking.booking_reference}
                expertSlug={expertSlug}
                durationMinutes={booking.duration_minutes}
                sessionFormat={booking.session_format as SessionFormat}
                customerTimezone={booking.customer_timezone}
              />
              <AdminCancelBookingButton bookingReference={booking.booking_reference} />
            </>
          ) : null}
        </div>
      </div>

      {pendingChangeRequest ? (
        <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-bg)] p-5">
          <h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-[var(--color-text)]">Pending Expert Reschedule Request</h2>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">{pendingChangeRequest.reason}</p>
        </section>
      ) : null}

      {managedLink ? (
        <section className="managed-note" role="note">
          <span className="ms" aria-hidden="true">
            call
          </span>
          <div>
            <strong>Call the expert to arrange this session.</strong> They were enrolled by an account manager
            {manager?.full_name ? ` (${manager.full_name}${manager.phone ? `, ${manager.phone}` : ""})` : ""} and meet in
            person only. Reserve a table at a venue, agree the time with them by phone, and don&apos;t share their number with
            the client.
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <ContactCard title="Client" person={customer} />
        <ContactCard title="Expert" person={expert} />
      </div>

      <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="mb-3 text-[15px] font-extrabold tracking-[-0.01em] text-[var(--color-text)]">Booking</h2>
        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <Field label="Customer" value={customerName} />
          <Field
            label="Expert"
            value={expertSlug ? `${expertName} (${expertSlug})` : expertName}
          />
          <Field label="Date & time" value={new Date(booking.start_at).toLocaleString()} />
          <Field label="Duration" value={`${booking.duration_minutes} minutes`} />
          <Field
            label="Format"
            value={SESSION_FORMAT_LABELS[booking.session_format as "online" | "in_person"] ?? booking.session_format}
          />
          <Field label="Expert price (excl. VAT)" value={formatMoney(booking.base_price)} />
          {booking.total_price != null ? (
            <>
              <Field label={`VAT (${formatVatRate(Number(booking.vat_rate))})`} value={formatMoney(booking.vat_amount ?? 0)} />
              <Field label="Customer pays" value={formatMoney(booking.total_price)} />
              <Field
                label={`Pivotroom commission (${formatVatRate(Number(booking.commission_rate))})`}
                value={formatMoney(booking.commission_amount ?? 0)}
              />
              <Field label="Expert payout" value={formatMoney(booking.expert_payout_amount ?? 0)} />
            </>
          ) : (
            <Field label="Customer pays" value={`${formatMoney(booking.base_price)} (booked before VAT pricing)`} />
          )}
        </dl>
      </section>

      {intake ? (
        <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
          <h2 className="mb-3 text-[15px] font-extrabold tracking-[-0.01em] text-[var(--color-text)]">Intake</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <Field label="Discussion topic" value={intake.discussion_topic} block />
            <Field label="Additional context" value={intake.additional_context} block />
            {intake.materials_to_review ? (
              <Field label="Materials to review" value={intake.materials_to_review} block />
            ) : null}
          </dl>
        </section>
      ) : null}

      <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="mb-3 text-[15px] font-extrabold tracking-[-0.01em] text-[var(--color-text)]">Payments</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">No payment submitted yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {payments.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-3 rounded-xl bg-[var(--color-bg)] p-3">
                <div>
                  <p className="text-sm font-medium text-[var(--color-text)]">
                    {Number(payment.amount_paid).toLocaleString()} {payment.currency}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Submitted {new Date(payment.submitted_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <PaymentStatusPill status={payment.payment_status as PaymentStatus} />
                  <Link
                    href={`/admin/payments/${payment.id}`}
                    className="text-sm font-medium text-[var(--color-accent)] hover:underline"
                  >
                    Review
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {cancellation ? (
        <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
          <h2 className="mb-3 text-[15px] font-extrabold tracking-[-0.01em] text-[var(--color-text)]">Cancellation</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <Field label="Cancelled by" value={cancellation.actor_type} />
            <Field label="Reason" value={cancellation.reason} block />
          </dl>
          {cancellation.financial_followup_required ? (
            <p className="mt-3 text-xs text-[var(--color-text-muted)]">
              This booking had a verified payment. Financial follow-up is required (Phase 11).
            </p>
          ) : null}
        </section>
      ) : null}

      {rescheduleHistory.length > 0 ? (
        <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
          <h2 className="mb-3 text-[15px] font-extrabold tracking-[-0.01em] text-[var(--color-text)]">Reschedule History</h2>
          <ul className="flex flex-col gap-3">
            {rescheduleHistory.map((reschedule) => (
              <li key={reschedule.id} className="rounded-xl bg-[var(--color-bg)] p-3 text-sm">
                <p className="text-[var(--color-text)]">
                  {new Date(reschedule.old_start_at).toLocaleString()} &rarr;{" "}
                  {new Date(reschedule.new_start_at).toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  By {reschedule.actor_type}
                  {reschedule.admin_override ? " (admin override)" : ""}
                  {reschedule.reason ? ` — ${reschedule.reason}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {booking.booking_status === "confirmed" ? (
        <section className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
          <h2 className="mb-3 text-[15px] font-extrabold tracking-[-0.01em] text-[var(--color-text)]">
            Notifications &amp; Calendar
          </h2>
          <dl className="mb-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <Field label="Calendar" value={calendarStatusLabel[booking.calendar_sync_status] ?? booking.calendar_sync_status} />
            <Field
              label="Meet created"
              value={booking.session_format === "online" ? (booking.calendar_meeting_url ? "Yes" : "No") : "N/A (in-person)"}
            />
          </dl>

          {integrationJobs.length === 0 ? (
            <div className="flex flex-col items-start gap-2">
              <p className="text-sm text-[var(--color-text-muted)]">
                No notification/calendar jobs on record for this booking (confirmed before Phase 9, or not yet backfilled).
              </p>
              <AdminBackfillIntegrationsButton bookingId={booking.id} bookingReference={booking.booking_reference} />
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {integrationJobs.map((job) => (
                <li key={job.id} className="flex items-center justify-between gap-3 rounded-xl bg-[var(--color-bg)] p-3">
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text)]">{INTEGRATION_JOB_TYPE_LABELS[job.jobType]}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {INTEGRATION_JOB_STATUS_LABELS[job.status]}
                      {job.attemptCount > 0 ? ` · ${job.attemptCount} attempt${job.attemptCount === 1 ? "" : "s"}` : ""}
                    </p>
                    {job.status === "failed" && job.lastError ? (
                      <p className="mt-1 text-xs text-[var(--color-danger)]">{job.lastError}</p>
                    ) : null}
                  </div>
                  {job.status === "failed" ? (
                    <AdminRetryJobButton jobId={job.id} bookingReference={booking.booking_reference} />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}

function Field({ label, value, block = false }: { label: string; value: string; block?: boolean }) {
  if (block) {
    return (
      <div>
        <dt className="text-xs font-medium text-[var(--color-text-muted)]">{label}</dt>
        <dd className="mt-1 whitespace-pre-wrap text-sm text-[var(--color-text)]">{value}</dd>
      </div>
    );
  }
  return (
    <div>
      <dt className="text-xs font-medium text-[var(--color-text-muted)]">{label}</dt>
      <dd className="text-sm text-[var(--color-text)]">{value}</dd>
    </div>
  );
}
