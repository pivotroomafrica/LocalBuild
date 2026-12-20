"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createOrganizationAction,
  inviteMemberAction,
  updateOrganizationAction,
  type OrgFormState,
} from "@/lib/org/actions";
import { COMPANY_TYPES } from "@/lib/interests/constants";

export const SIZE_OPTIONS = [
  { value: "1-10", label: "1–10 people" },
  { value: "11-50", label: "11–50 people" },
  { value: "51-200", label: "51–200 people" },
  { value: "201-1000", label: "201–1,000 people" },
  { value: "1000+", label: "More than 1,000" },
];

function Notice({ state }: { state: OrgFormState }) {
  if (state.error) {
    return (
      <p className="notice err" role="alert">
        {state.error}
      </p>
    );
  }
  if (state.ok) {
    return (
      <p className="notice ok" role="status">
        {state.ok}
      </p>
    );
  }
  return null;
}

/** First step of the company app: name the company (more comes later). */
export function CreateOrgForm() {
  const [state, action, pending] = useActionState<OrgFormState, FormData>(async (prev, formData) => {
    const result = await createOrganizationAction(prev, formData);
    // Full load so the new workspace cookie is in place for the app.
    if (result.goTo) window.location.assign(result.goTo);
    return result;
  }, {});

  return (
    <form action={action} className="app-form">
      <Notice state={state} />
      <div className="field">
        <label htmlFor="org-name">Company name</label>
        <input id="org-name" name="name" className="input" required maxLength={150} autoComplete="organization" placeholder="e.g. Awash Logistics PLC" />
      </div>
      <div className="app-form-row">
        <div className="field">
          <label htmlFor="org-industry">Industry</label>
          <input id="org-industry" name="industry" className="input" maxLength={100} placeholder="e.g. Logistics" />
        </div>
        <div className="field">
          <label htmlFor="org-size">Size</label>
          <select id="org-size" name="size_range" className="input" defaultValue="">
            <option value="">Choose…</option>
            {SIZE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="app-form-row">
        <div className="field">
          <label htmlFor="org-city">City</label>
          <input id="org-city" name="city" className="input" maxLength={100} defaultValue="" placeholder="e.g. Addis Ababa" />
        </div>
        <div className="field">
          <label htmlFor="org-country">Country</label>
          <input id="org-country" name="country" className="input" maxLength={100} defaultValue="Ethiopia" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="org-website">
          Website <span className="muted">(optional)</span>
        </label>
        <input id="org-website" name="website" className="input" maxLength={300} inputMode="url" placeholder="awashlogistics.com" />
      </div>
      <button type="submit" className="btn btn-ink md" disabled={pending}>
        {pending ? "Creating…" : "Create workspace"}
      </button>
    </form>
  );
}

/** Add a teammate by email or Ethiopian phone (owners/admins only). */
export function InviteForm({ orgId }: { orgId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<OrgFormState, FormData>(inviteMemberAction, {});
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="app-form">
      <Notice state={state} />
      <input type="hidden" name="org" value={orgId} />
      <div className="app-form-inline">
        <div className="field">
          <label htmlFor="invite-contact">Email or phone</label>
          <input id="invite-contact" name="contact" className="input" required maxLength={200} placeholder="name@company.com or 0911…" />
        </div>
        <div className="field" style={{ flex: "0 0 140px", minWidth: 0 }}>
          <label htmlFor="invite-role">Role</label>
          <select id="invite-role" name="role" className="input" defaultValue="member">
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button type="submit" className="btn btn-ink md" disabled={pending}>
          {pending ? "Adding…" : "Add"}
        </button>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>
        If they already use Pivotroom with that email or phone, they&apos;re added right away. Otherwise they join when they sign in with it.
      </p>
    </form>
  );
}

export type OrgProfile = {
  id: string;
  name: string;
  industry: string | null;
  size_range: string | null;
  country: string | null;
  city: string | null;
  website: string | null;
  description: string | null;
  offers: string[];
  needs: string[];
  company_type: string | null;
  products_services: string[];
  regions_served: string[];
};

/** Company profile (what others will match against in later phases). */
export function OrgProfileForm({ org, canEdit }: { org: OrgProfile; canEdit: boolean }) {
  const [state, action, pending] = useActionState<OrgFormState, FormData>(updateOrganizationAction, {});
  return (
    <form action={action} className="app-form">
      <Notice state={state} />
      <input type="hidden" name="org" value={org.id} />
      <fieldset disabled={!canEdit} style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 14 }}>
        <div className="field">
          <label htmlFor="s-name">Company name</label>
          <input id="s-name" name="name" className="input" required maxLength={150} defaultValue={org.name} />
        </div>
        <div className="app-form-row">
          <div className="field">
            <label htmlFor="s-industry">Industry</label>
            <input id="s-industry" name="industry" className="input" maxLength={100} defaultValue={org.industry ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="s-size">Size</label>
            <select id="s-size" name="size_range" className="input" defaultValue={org.size_range ?? ""}>
              <option value="">Choose…</option>
              {SIZE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="app-form-row">
          <div className="field">
            <label htmlFor="s-city">City</label>
            <input id="s-city" name="city" className="input" maxLength={100} defaultValue={org.city ?? ""} />
          </div>
          <div className="field">
            <label htmlFor="s-country">Country</label>
            <input id="s-country" name="country" className="input" maxLength={100} defaultValue={org.country ?? ""} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="s-website">Website</label>
          <input id="s-website" name="website" className="input" maxLength={300} defaultValue={org.website ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="s-description">About the company</label>
          <textarea id="s-description" name="description" className="input" rows={3} maxLength={2000} defaultValue={org.description ?? ""} />
        </div>
        <div className="field">
          <label htmlFor="s-offers">What you offer</label>
          <textarea id="s-offers" name="offers" className="input" rows={2} maxLength={1000} defaultValue={org.offers.join(", ")} placeholder="Freight forwarding, Cold storage" />
        </div>
        <div className="app-form-row">
          <div className="field">
            <label htmlFor="s-type">Company type</label>
            <input id="s-type" name="company_type" className="input" list="s-type-list" maxLength={60} defaultValue={org.company_type ?? ""} placeholder="e.g. Distributor" />
            <datalist id="s-type-list">
              {COMPANY_TYPES.map((type) => (
                <option key={type} value={type} />
              ))}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="s-regions">Regions / cities you serve</label>
            <input id="s-regions" name="regions_served" className="input" maxLength={600} defaultValue={org.regions_served.join(", ")} placeholder="Oromia, Adama, Addis Ababa" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="s-products">Products and services</label>
          <textarea id="s-products" name="products_services" className="input" rows={2} maxLength={1000} defaultValue={org.products_services.join(", ")} placeholder="Bottled juice, Cold-chain delivery" />
        </div>
        <div className="field">
          <label htmlFor="s-needs">What you&apos;re looking for</label>
          <textarea id="s-needs" name="needs" className="input" rows={2} maxLength={1000} defaultValue={org.needs.join(", ")} placeholder="Buyers in the Gulf, Export advice" />
        </div>
        {canEdit ? (
          <button type="submit" className="btn btn-ink md" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            Only the owner or an admin can edit the company.
          </p>
        )}
      </fieldset>
    </form>
  );
}
