import { setExtraLabels } from "../extraLabels";
import { randomUUID } from "node:crypto";
import { demoChildren, demoMode } from "../demo";
import { reviewMode } from "../mode";
import type { ChildRow } from "../types";
import { createCampaign, type Campaign } from "./service";
import { seedCampaignReview } from "./seed";
import { createMemoryStore, createSupabaseStore, emptyState } from "./store";
import { DEFAULT_MAX_AGE } from "./rules";
import { applyCampaignToDrive } from "../drive";
import { setNotifyOverride } from "../adoptionNotice";

/** Keep DRIVE and the notice list in step with the saved campaign settings, re-read at most every 20 seconds per server instance. */
let syncedAt = 0;
export function forceSettingsSync() { syncedAt = 0; }
async function syncSettings(c: Campaign) {
  if (Date.now() - syncedAt < 20_000) return;
  syncedAt = Date.now();
  try { const { campaign } = await c.store.getConfig(); applyCampaignToDrive(campaign); setExtraLabels(campaign.intake); setNotifyOverride(campaign.messages.notifyEmails); } catch { /* keep the previous values */ }
}

type Holder = { campaign: Campaign; ready: Promise<void> };
const g = globalThis as unknown as { __angelCampaign?: Holder };

function demoRows() {
  const state = emptyState();
  const rows: ChildRow[] = demoChildren();
  for (const r of rows) {
    if (r.family) state.families.set(r.family.id, { ...r.family, phone_norm: null, email_norm: null });
    if (r.sponsor) state.sponsors.set(r.sponsor.id, { ...r.sponsor, email_norm: r.sponsor.email.toLowerCase() });
    state.children.push({ ...r, family: undefined, sponsor: undefined });
    state.no = Math.max(state.no, r.no);
    state.code = Math.max(state.code, r.no);
  }
  state.settings = { maxAge: DEFAULT_MAX_AGE, maxAgeConfirmed: true, labelStock: null };
  return state;
}

export function createSeededReviewCampaign() {
  // Use the same fictional IDs across preview instances for the initial records.
  // Records created after seeding still use random IDs.
  let seedId = 0;
  let seeding = true;
  const store = createMemoryStore(emptyState(), () =>
    seeding ? `a1200000-2026-4000-8000-${String(++seedId).padStart(12, "0")}` : randomUUID(),
  );
  const campaign = createCampaign(store);
  return { store, campaign, ready: seedCampaignReview(campaign).finally(() => { seeding = false; }) };
}

function fresh(): Holder {
  if (reviewMode()) {
    return createSeededReviewCampaign();
  }
  return { campaign: createCampaign(createMemoryStore(demoRows())), ready: Promise.resolve() };
}

/** Review build and local demo use fictional in-memory data. Everything else uses Supabase. */
export async function getCampaign(): Promise<Campaign> {
  if (demoMode()) {
    g.__angelCampaign ??= fresh();
    await g.__angelCampaign.ready;
    await syncSettings(g.__angelCampaign.campaign);
    return g.__angelCampaign.campaign;
  }
  const live = createCampaign(createSupabaseStore());
  await syncSettings(live);
  return live;
}

export async function resetCampaignReview(): Promise<void> {
  g.__angelCampaign = fresh();
  await g.__angelCampaign.ready;
}
