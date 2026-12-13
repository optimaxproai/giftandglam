# Gift & Glam Virtual Angel Tree: living feature list

**Read this first in any new chat.** It is the single source of truth for what is built, what is decided, and what is
planned. Keep it updated in the same pull request as any feature change (stale entries are bugs).
Last updated: 2026-12-05 (after PR #43 drafts/preview and the wizard mockup v3).

Older, detailed handoffs: `docs/PRD.md` (original product spec), `docs/2026_GIFT_CYCLE_HANDOFF.md`,
`docs/2026_FINAL_POLISH_HANDOFF.md`. Where they disagree with this file, this file wins.

Legend: **BUILT** (merged to main) · **DECIDED** (agreed, not built) · **MOCKED** (design approved, not built) · **IDEA** (not committed).

## 1. What this is

A white-label "virtual Angel Tree" gift-drive site by OptiMaxProAI (first customer: Paradigm & Oh MyMy's Gift & Glam).
Families are entered by organizers, each child becomes an ornament ("angel") on a public tree, sponsors adopt a child
with no account, shop the wish list, and return gifts. Stack: Next.js 14 App Router, TypeScript, plain CSS
(`app/globals.css`), Supabase, Vercel, Resend (email), Anthropic (import parsing), Vitest.
Repo `optimaxproai/giftandglam`, `main` auto-deploys. Unrelated to OptiEatsAI.

## 2. Architecture decisions (DECIDED)

| Decision | Detail |
|---|---|
| One copy per customer | Each white-label customer gets their **own deployment and their own Supabase database**. No multi-tenancy. Customer differences live in settings, never in forks. |
| Your sales tool | OptiMaxProAI's own back end is a **demo copy** used to walk a prospect to the preview page. It never goes live. |
| Provisioning | First 2–3 customers: a manual checklist (Supabase project, schema, Vercel project, env vars, domain, invite first organizer). Automate after we see what varies. |
| Schema updates | Migrations in `supabase/migrations/` are applied to every customer database. Keep a list and script it when there is more than one. |
| Children's privacy | All tables server-only (RLS on, no policies). Public output goes through `toPublic` in `lib/child.ts` (tested): no full names, parent details, sponsor identity or notes. |

## 3. Built features

### Public site
- BUILT Home page with tree, countdown, progress, filters (search, age, gender, availability), ways to donate, sponsor wall, Share the Joy (copyable link, QR flyer). Shared logic in `components/PublicHome.tsx`; `app/page.tsx` is a thin wrapper.
- BUILT Tree layout: scattered ornaments (deterministic jitter, edges pulled inward, minimum spacing) in `lib/treeLayout.ts`.
- BUILT Ornament shapes plus custom ornament artwork (replaces the ball for every child, about 56 px, 256×256 PNG/WebP).
- BUILT Child page `/angel/[id]`: sizes, wishes, siblings by first name, atomic first-come adoption (`claim_child`).
- BUILT Sponsor My Angels `/mine/[token]` (no account): checklist, bought/received, Done shopping, thank-you page, download/print list, recovery by email. Self-release disabled for 2026.
- BUILT Donations (store gift cards, extra gifts, party expenses, other ways to give), donor form, organizer management.
- BUILT Privacy Policy and Terms pages (need lawyer review, see section 7).

### Organizer back end (`/admin`)
- BUILT Sign-in: password, emailed link, 6-digit code, reset; allow-list `ANGEL_ADMIN_EMAILS`; session refresh middleware.
- BUILT Import: PDF/photo/email/text read by Claude, siblings grouped, cropped photos; CSV import (21 columns, dedupe); manual household add/edit.
- BUILT Children table, child profile with private parent panel, status flow (available, claimed, purchased, returned, given), gift card status.
- BUILT Gifts: individual gift records, By Angel / By Gift views, received/given tracking, shopping lists.
- BUILT Gift switch + confetti: the Purchased checkbox in the child editor is now a small sliding switch (same colors: gold sponsor, green received, grey team/donation; no label, so it fits the column). When a sponsor taps "Done shopping" and confirms, confetti falls once and a thank-you line shows (`components/MineActions.tsx`); when an organizer turns on "Shopping complete" in the Sponsorship panel a smaller burst plays. Only on the change, never on page load, and skipped when the device asks for reduced motion (`lib/confetti.ts`). Visual only, no schema change.
- BUILT Purchased checkbox on every gift in the child editor (`components/admin/GiftCheck.tsx`): a column where the big remove x was; the x is now a small corner mark so each gift stays one row. Empty = not yet, gold = sponsor says bought (the sponsor ticked it on their page, or the organizer ticked it here), green = received (locked), grey = organizer / donation covered (change on the Gifts list). Ticking saves at once through `/api/admin/gifts` (same record the sponsor checklist uses, no schema change). New or unsaved rows have no box until saved. Renaming a gift keeps its tracking: the save sends `renames`, and `carryOverRenames` (lib/giftItems.ts) copies purchased / received / donation to the renamed record. New-family and import editors are unchanged.
- BUILT Gift report (`/admin/gift-report`, organizer only): gifts sponsors SAY they bought (their own check-off, `purchase_source = sponsor`) next to gifts still outstanding, per adopted angel. Choose both / only said-bought / only outstanding, and all sponsors or only those who pressed Done shopping. Print and CSV download (`/api/admin/gift-report`, spreadsheet-safe cells, first name only). "Said bought" stays separate from Received, which an organizer confirms on the Gifts page. Organizer purchases and donation-covered gifts are handled, so they are not listed. No schema change; no public page touched. Logic and tests: `lib/giftReport.ts`.
- BUILT Sponsors: contacts table, copyable reminder text, per-field Display choices (what shows on the tree page), sponsor logos.
- BUILT Print: labels (many art designs, label stock setting), tree sheets, check-in sheets.
- BUILT Search, progress report, campaign impact scoreboard, past-campaign archive, Start next year (blocked while unpublished changes exist).

### Settings hub (`/admin/settings`)
Tabs: Campaign, Look, Artwork, The Tree page, Family intake, Gifts & drop-off, Sponsors & messages, Safety, Team, Account, Go live, Platform.
- BUILT Six campaign types with suggested wording; colors; every home-page sentence editable; what a child is called.
- BUILT Artwork uploads (logo, banner, ornament, etc.) with size guides.
- BUILT Family intake: which extra questions to ask, required/off.
- BUILT Gifts & drop-off: due date, giveaway day, drop-off location/address/hours/instructions, minimum gifts per child (`lib/campaignConfig.ts`, `lib/drive.ts`).
- BUILT Settings lock: code-protected tabs (campaign, look, design, treepage, intake, platform). Always open: gifts, sponsors, safety, team, account, go live. (`lib/settingsLock.ts`)
- BUILT Platform area (OptiMaxProAI only, `ANGEL_PLATFORM_EMAILS`): pause, limits; changes are immediate, not part of the draft.
- BUILT Go-live checklist (`goLiveChecks` in `lib/campaignConfig.ts`) and terms acceptance recorded.

### Drafts and preview (PR #43)
- BUILT Saving settings or artwork writes a **draft** only. Public pages read **live** config only.
- BUILT `/admin/preview`: the draft in an iframe at Desktop/Tablet/Phone widths, a list of changes, **Make this live**, Keep editing, Discard draft. Adopting is disabled in preview.
- BUILT Gifts, sponsors and messages are editable without the settings code; everything else needs the code, also at publish.
- Code: `lib/campaignDraft.ts`, `lib/campaign/store.ts`, `driveFor()` (pure, so drafts preview without touching shared globals).

## 4. Next up: the approved plan

Mockup: https://claude.ai/artifact/VFDyvz3SpSMLWSQaU5pErD (Wizard A, version 3; local copy was `wizard-mock.html`).

| Phase | Scope | Status |
|---|---|---|
| 1 | **Mail-in option** for gifts (see below); **Go Live = essentials only**; drop-off **hours required**; **responsibility checkbox** under Children & privacy and on the last step, recorded with who and when | BUILT in PR #45 (review before merging). Publishing is not blocked by the checklist yet; the wizard (Phase 2) will gate **Make my campaign live** on the required items |
| 2 | **Setup wizard** (Wizard A): 7 steps, "N of 7 done" progress bar, "N missing" panel split Required / Recommended with Fix buttons, autosave indicator, Jump-to select, live preview pane; after go-live the same steps become the Settings hub; **All settings** keeps every current tab reachable | BUILT in the Phase 2 PR (see below) |
| 3 | **Thank-you emails to sponsors**: a Communications toggle that really sends, with a hard per-campaign cap, test-to-me, adopters only, one per sponsor, unsubscribe link, never a child's name. Cap is **separate** from the add-on allowance | DECIDED |
| 4 | **Communications add-on** (extra cost): email drafts for campaign moments (launch, 20 days, 10 days, last call, thank-you), audience, tone, optional 1–2 sentence direction; Facebook/Instagram/Story captions and template-built graphics (1200×630, 1080×1080, 1080×1920). **Copy and download only; nothing is sent or posted** (sending is a later version). Facts come from campaign data; no child details used | MOCKED |
| 5 | **Provisioning** checklist, then automation; demo copy as the sales walkthrough (6 slides ending in "Create their workspace") | DECIDED |

### Setup guide (BUILT, Phase 2)
`/admin/settings` opens a **Setup guide** (wizard) by default until the required items are done (a `?tab=` link or **All settings** shows the original tab strip, which is unchanged and still holds every area, including Team, Account, Sponsors & messages, Children & privacy and Platform). Seven steps defined in `lib/wizard.ts` (`WIZARD_STEPS`) reuse the existing Settings sections, so nothing is built twice: Your campaign, Dates & gifts back, Look & words, Your artwork, The home page, Family intake, Review & go live. Progress ("N of 7 steps done") comes from data for the steps with required data and from "opened" for choice steps (stored in the browser). The "N missing" panel splits Required / Recommended with Fix buttons (each `goLiveChecks` item has a `fix` target). Edits **autosave as a draft** after about 1.4 s; a live preview iframe (`/admin/preview/frame`) reloads after each save. The last step's button is **Preview & make live** and stays disabled until the required items pass; the same rule is enforced on the server in the `publish` action and on `/admin/preview`. Locked steps show a note until the settings code is entered (same lock rules as before).

### Go Live: essentials only (BUILT)
Required: campaign name; gifts-due date; a way to get gifts back (drop-off location + address + **hours**, or mail-in address + order-by date, or both); the responsibility confirmation.
Recommended (never blocks): organization name, giveaway day, logo, own ornament art, a second organizer, first families (import after going live).
Implemented in `goLiveChecks` (each check has `required`) and `readyToGoLive`; `returnReady` validates drop-off/mail fields. Last updated for Phase 1.

### Mail-in gifts (BUILT in PR #45)
Sponsors may buy online (Amazon, Target, Walmart) and ship to the organization. Gifts config gets: return method (drop-off / mail / both), ship-to name, mailing address, order-by date, instructions. Rules: use a staffed address, not a home; sponsors write the **angel code** on the package or gift message, **never the child's name**. Config: `gifts.returnMethod` (`dropoff`/`mail`/`both`, default `both`), `mailTo`, `mailAddress`, `shipBy`, `mailInstructions`. Flows into the tree-page tokens (`{mailto}`, `{ship_by}`), adoption and Done-shopping emails, My Angels, the thank-you page and print sheets via `DRIVE` / `onlineOrderNote()` in `lib/drive.ts`. Drop-off-only campaigns omit the online-ordering text; mail-only omit the drop-off section. A customer's emails never show the original drive's salon phone number (only the default config does).

### Responsibility checkbox (BUILT in PR #45, needs lawyer)
Wording: "I will review the Privacy Policy and Terms of Use with my organization's council, and I accept responsibility for how this campaign collects and uses families' information." Shown under Children & privacy and on Go live; stored through `accept_terms` as `termsAcceptedBy/At` (who and when). `RESPONSIBILITY_TEXT` in `lib/campaignConfig.ts`. Not legal advice; a lawyer must review it and the Terms before real customers.

## 4b. Roles, onboarding and pricing (added 2026-12-05; DECIDED unless marked OPEN)

- **Words (BUILT, applied to public pages, My page and sponsor emails):** three settings under Look > "Words we use": what a child is called (`childWord`), what the giver is called (`sponsorWord`: sponsor, donor, supporter...) and what the campaign is called (`programWord`: "Virtual Angel Tree", "Giving Tree", "Launch Fund"). `lib/words.ts` `wordsFor(config)` gives every form (singular/plural/lowercase/"a" or "an"); `tokenVars` adds `{giver}`, `{givers}`, `{a_giver}`, `{children}`, `{program}` for the editable page text. Applied to: nav and browser title, tree page, claim form, Our Sponsors list, thank-you page, My page (and its tab title), angel page, Done shopping dialog, impact scoreboard, share box, and the sponsor emails (confirmation, Done shopping thank-you) via `lib/mailBrand.ts` (`LEGACY_BRAND` = the original drive's exact wording when no brand is passed). Defaults are unchanged for Gift & Glam. **Still hardcoded (Phase "strip Gift & Glam"):** admin screens say "sponsor", the organizer contact email/phone (`organizerEmail`, `DONATIONS`), `toyDonation` line, legal pages, flyer image, the cron/digest emails.
- **Donor recognition (BUILT Dec 6 2026):** a donor is not a sponsor (a sponsor picks a child; a donor gives toward the drive and may deserve public thanks). Donations tab > edit donor has "Show this donor on The Tree page" + optional organization + logo; it creates/updates the matching `sponsor_contacts` row by email (no schema change; existing phone/notes/links are kept), and the public section is now titled **Our Donors** (name, organization, logo only; never email, amount or details). Donations rows show an "On The Tree" badge. Admin labels on the old Sponsor contacts box now say donors. Logic in `lib/donorRecognition.ts`. Public heading is fixed "Our Donors" for now; making it a customizable word is OptiGiveAI work.
- **Custom campaign types (BUILT):** presets in `lib/campaignPresets.ts`: season, school, care, **agingout** ("Youth aging out of foster care": Youth / Supporter / Launch Fund, launch-kit wording), relief, food, custom. A preset fills words, tree-page text and intake choices; organizers can edit every line afterwards.
- **Roles (BUILT):** Owner (`ANGEL_PLATFORM_EMAILS`, everything), Organizer (`ANGEL_ADMIN_EMAILS`, the church, everything), and **Assistant** (`ANGEL_ASSISTANT_EMAILS`, the virtual assistant). Rules live in `lib/roles.ts`; helpers `staffUser(area)` / `requireStaff(area)` / `staffRole()` in `lib/auth.ts`; the middleware lets an assistant reach only the allow-listed paths. **Deny by default:** assistants are not on the organizer list, so every route not deliberately opened to them keeps refusing them (`adminUser()` is null for an assistant). An assistant can open Settings, Preview and Go live and publish, but cannot confirm the responsibility box or start a new year (organizer only). **Managed services:** the church can switch on "Let our assistant help with families" (Settings > Team, `/api/admin/assistant-access`, stored in `drive_settings.assistant_access`, off by default, revocable immediately, records who and when). That adds Families and Import (and the child photos they show), and still never sponsors, givers, donations, gifts, labels, search or the child detail page. `lib/roles.test.ts` scans every route and fails if a private one starts accepting the staff helpers. Pricing tiers: DIY $500 (the church loads its own families) and Managed $1,000 (the assistant loads them, which needs the church's switch on).
- **Resolved:** the draft checklist's Stage 5 (VA loads families) is allowed only in the Managed tier, and only while the church has the switch on. DIY: the church organizer loads families.
- **Onboarding control center (PLANNED, in the OptiMaxProAI copy, not the customers'):** one record per church, the intake-call form (required fields listed in the checklist), a checklist per role (Owner sees all, VA sees only VA items, tech owner sees Stage 3), and an export that seeds the new church's settings. On go-live the church's own site sends a "thank you for signing up, here are your next steps" email with their admin link (reuses the Phase 3 sender).
- **Checklist drift to fix:** mail-in gifts now exist; going live no longer needs two organizers or an approved child; the responsibility checkbox replaces "accept the Terms"; the setup guide replaces the tab order in Stage 4.
- **Price (OPEN):** founder's latest idea: $1,500 total, $500 deposit, $1,000 returned to the church as a donation (net to the church $500). Recommendation: do not move $1,000 out and back; show it as an invoice line "Founders credit (-$1,000)" so $500 is the real price, and state the annual renewal up front. Needs an accountant's view (rebate vs donation).
- **Signing and payment flow (PLANNED, in the OptiMaxProAI control center):** after the intake call, email the church a unique expiring link to `/agree/<token>`: what they get and what is not included, price and payment terms, Privacy Policy and Terms confirmation, the responsibility sentence, signer name and title, typed-name e-signature with an audit trail (time, IP, document version), then a payment link (Stripe) shown after signing; a signed copy is emailed to both sides; a Stripe webhook marks "paid" and starts the tech-owner setup checklist. Agreement wording lives in the repo as a versioned document (lawyer-reviewed) and each signature stores the version. Version 1 can be a Stripe Payment Link with a required terms checkbox plus an off-the-shelf e-sign template, before building the custom page.

## 5. Communications rules (DECIDED)
- Campaign emails: copy-only in this version. Send-from-the-app is the next version.
- Only the sponsor thank-you sends automatically (Phase 3), through Resend, capped and opt-out-able.
- Add-on priced as an add-on with a monthly allowance (idea: 40 emails + 20 graphic sets); price to be validated with the first customers and must cover AI costs. Graphics come from templates, not AI images.

## 6. Ideas (not committed)
Customer billing inside the app; auto-send campaign emails; scheduled sends; SMS; multi-year reporting; parent-facing apply form; manual photo re-crop; shared rate-limit store.

## 7. Open items and reminders
- Legal review of Terms, Privacy, and the responsibility sentence.
- Make the GitHub repo private; confirm rights to all artwork.
- Vercel env: `ANGEL_PLATFORM_EMAILS` (set, 3 emails; must also be in `ANGEL_ADMIN_EMAILS`; redeploy after changing), `RESEND_API_KEY`, `ANGEL_FROM_EMAIL`, `NEXT_PUBLIC_SITE_URL`, optional `ANGEL_DROP_OFF_*` overrides, `CRON_SECRET` before Dec 2027.
- First visit to Settings: create the settings code (two fields).
- Decide Communications add-on price after first customer feedback.

## 8. Working conventions and gotchas
- **Never** merge a PR unless the owner says "merge it". Apply DB migrations (Supabase MCP) right before merging when a PR needs one.
- GitHub through `gh api` REST only (porcelain/GraphQL blocked). Merge: `gh api -X PUT repos/optimaxproai/giftandglam/pulls/N/merge -f merge_method=merge`.
- Local `origin/main` can be stale: `git fetch origin main` then `git checkout -B <branch> FETCH_HEAD`. Never `git checkout <branch> -- file` over uncommitted edits.
- Config lives in `drive_settings` (key/value jsonb, server-only): `max_age`, `label_stock`, `campaign_config` (live), `campaign_draft`, `platform_config`, `campaign_archive`, `design_<kind>`, `draft_design_<kind>`, `settings_lock`.
- Public pages must read live config only; use `loadConfig({draft})` / `driveFor(c)` for previews, never mutate `DRIVE`.
- Tests: `npm test`, `npm run typecheck`, `npm run build`. Browser testing: `ANGEL_REVIEW=1 npx next start -p <port>` after a build; use a new port each time; a fresh server has no lock code, so set one before unlocking tabs.
- Tailwind is not used; plain CSS only.
- Use fictional data in demos and tests; never real children.

## 9. Where to look

| Need | File |
|---|---|
| Campaign config schema and defaults, go-live checks | `lib/campaignConfig.ts` |
| Draft/publish logic | `lib/campaignDraft.ts`, `app/api/admin/settings/route.ts` |
| Drop-off and dates text | `lib/drive.ts`, `lib/campaignView.ts` |
| Settings UI | `components/admin/CampaignSettings.tsx`, `components/admin/settings/` |
| Preview | `app/admin/preview/`, `components/admin/PreviewClient.tsx` |
| Adoption and sponsor emails | `app/api/claim/route.ts`, `lib/adoptionNotice.ts`, `lib/sponsorMail.ts` |
| Tree | `components/InteractiveTree.tsx`, `lib/treeLayout.ts` |
| Public data safety | `lib/child.ts` (`toPublic`) and its tests |
