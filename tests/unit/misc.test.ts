import { test } from "node:test";
import assert from "node:assert/strict";
import { messageForPeople, TRY_AGAIN } from "../../lib/supabase/errors.ts";
import { daysLeft, trialStateOf } from "../../lib/interests/trial.ts";

test("only messages meant for people reach the screen", () => {
  assert.equal(messageForPeople({ code: "22023", message: "Choose a plan." }), "Choose a plan.");
  assert.equal(messageForPeople({ code: "42501", message: "not authorized" }, "No."), "No.");
  assert.equal(messageForPeople({ code: "23505", message: 'duplicate key value violates "x_pkey"' }), TRY_AGAIN);
  assert.equal(messageForPeople(null), TRY_AGAIN);
});

test("trial states follow the same rules as org_trial_state()", () => {
  const now = Date.parse("2026-12-21T12:00:00Z");
  const base = { plan: "free", trial_started_at: null, trial_first_match_at: null, trial_ends_at: null };
  assert.equal(trialStateOf(base, now), "available");
  assert.equal(trialStateOf({ ...base, trial_started_at: "2026-12-01T00:00:00Z" }, now), "waiting");
  const started = { ...base, trial_started_at: "2026-12-01T00:00:00Z", trial_first_match_at: "2026-12-02T00:00:00Z" };
  assert.equal(trialStateOf({ ...started, trial_ends_at: "2026-12-30T00:00:00Z" }, now), "active");
  assert.equal(trialStateOf({ ...started, trial_ends_at: "2026-12-20T00:00:00Z" }, now), "ended");
  assert.equal(trialStateOf({ ...started, plan: "growth" }, now), "converted");
  assert.equal(trialStateOf({ ...base, plan: "growth" }, now), "none");
});

test("daysLeft rounds up and never goes below zero", () => {
  const now = Date.parse("2026-12-21T12:00:00Z");
  assert.equal(daysLeft("2026-12-22T00:00:00Z", now), 1);
  assert.equal(daysLeft("2026-12-01T00:00:00Z", now), 0);
  assert.equal(daysLeft(null, now), 0);
});
