"use client";

import { useActionState, useState } from "react";
import {
  createManagerAction,
  resetManagerPasswordAction,
  setManagerActiveAction,
  type CreateManagerState,
  type ManagerActionState,
} from "@/lib/managers/admin";
import { NameFields } from "@/components/auth/NameFields";
import { PhoneField } from "@/components/ui/PhoneField";
import { TextField } from "@/components/ui/TextField";
import { ManagerAccessSwitch } from "@/components/admin/ManagerAccessSwitch";

/** The one-time password box: shown once, with a copy button. */
function TempPassword({ email, password }: { email?: string; password: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="temp-pw" role="status">
      <p style={{ margin: 0 }}>
        Give {email ? <strong>{email}</strong> : "them"} this temporary password. It&apos;s shown only once; they&apos;ll
        choose their own when they sign in.
      </p>
      <div className="temp-pw-row">
        <code className="num">{password}</code>
        <button
          type="button"
          className="btn btn-line md"
          onClick={() => {
            navigator.clipboard?.writeText(password).then(() => setCopied(true), () => {});
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

export function CreateManagerForm() {
  const [state, action, pending] = useActionState<CreateManagerState, FormData>(createManagerAction, {});
  const [formKey, setFormKey] = useState(0);
  if (state.created) {
    return (
      <div className="stack" style={{ gap: 14 }}>
        <p style={{ margin: 0, fontWeight: 600 }}>{state.created.name} can now sign in with their email.</p>
        <TempPassword email={state.created.email} password={state.created.password} />
        <button type="button" className="btn btn-line md" style={{ alignSelf: "flex-start" }} onClick={() => setFormKey((k) => k + 1)}>
          Add another
        </button>
      </div>
    );
  }
  if (state.existing) {
    return (
      <div className="stack" style={{ gap: 14 }}>
        <p style={{ margin: 0 }}>
          <strong>{state.existing.email}</strong> already has a Pivotroom account ({state.existing.name}). Turn on
          account-manager access for it with the switch. They sign in with their own password, as now.
        </p>
        <ManagerAccessSwitch userId={state.existing.id} name={state.existing.name} initialOn={state.existing.isManager} />
        <button type="button" className="btn btn-line md" style={{ alignSelf: "flex-start" }} onClick={() => setFormKey((k) => k + 1)}>
          Add another
        </button>
      </div>
    );
  }
  return (
    <form key={formKey} action={action} className="stack" style={{ gap: 14, maxWidth: 520 }}>
      <NameFields />
      <TextField label="Email (they sign in with it)" name="email" type="email" autoComplete="off" required />
      <PhoneField label="Phone (optional)" />
      {state.error ? (
        <p className="notice err" role="alert" style={{ margin: 0 }}>
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="btn btn-ink md" disabled={pending} style={{ alignSelf: "flex-start" }}>
        {pending ? "Creating…" : "Create account manager"}
      </button>
    </form>
  );
}

export function ManagerRowActions({ id, active }: { id: string; active: boolean }) {
  const [resetState, reset, resetting] = useActionState<ManagerActionState, FormData>(resetManagerPasswordAction, {});
  const [toggleState, toggle, toggling] = useActionState<ManagerActionState, FormData>(setManagerActiveAction, {});
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <form
          action={reset}
          onSubmit={(event) => {
            if (!window.confirm("Make a new temporary password? Their current password stops working.")) event.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={id} />
          <button type="submit" className="btn btn-line md" disabled={resetting}>
            {resetting ? "…" : "New password"}
          </button>
        </form>
        <form action={toggle}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="active" value={active ? "0" : "1"} />
          <button type="submit" className="btn btn-line md" disabled={toggling}>
            {toggling ? "…" : active ? "Pause access" : "Restore access"}
          </button>
        </form>
      </div>
      {resetState.password ? <TempPassword password={resetState.password} /> : null}
      {resetState.error || toggleState.error ? (
        <p className="notice err" style={{ margin: 0 }}>
          {resetState.error || toggleState.error}
        </p>
      ) : null}
    </div>
  );
}
