# Ivakus Growth OS | Master build blueprint

**Product requirements and implementation specification · Version 0.2 · 4 December 2026 · Engineering owner: Karthik**

## How to use this document

Chapters 1–2 define the operating model and acquisition routes. Chapters 3–5 specify the content factory, CRM, resident lifecycle, automation and staff screens. Chapter 6 defines system boundaries, data and provider contracts. Chapter 7 provides dependency-ordered delivery slices, test fixtures, cost assumptions and recovery procedures. Use requirements and expected outcomes to create engineering tickets. Pilot timing and budget examples are adjustable proposals. Production events, permissions and feature availability require the named owner's verification.

**Navigation:** [Marketing Studio](#studio) · [CRM and customer lifecycle](#lifecycle) · [Automation and cockpit](#automation) · [Data and integrations](#architecture) · [Delivery and tests](#delivery)

### Seven chapters and their acceptance outcomes

| Chapter | Decision it owns | What Karthik must eventually demonstrate |
|---|---|---|
| 1. Growth operating model | Who owns each decision, how a building is counted, how a day runs and which policies can change | The founder can explain the acquisition count, staff workload and largest loss point for one reporting period. |
| 2. Acquisition playbooks | How each source enters the journey, how leads advance or stop, and when people intervene | A digital lead self-onboards, a field lead gets committee approval and a stalled case is recovered or closed. No mandatory rep touch for self-service. |
| 3. Marketing Studio and brand library | Editorial planning, research, claims, creative production, localisation, rights, approval, distribution and reuse | Trace one objection through a numbered master, Telugu and English variants, web and social placements, publication receipts and downstream results. |
| 4. Sales CRM, onboarding and retention | Entities, configurable stage views, mobile field work, demo, product handoff, activation, repeat use, recovery and gated Discover | Two contacts and three enquiries produce one verified building; the same building enters the correct resident education and retention cohorts. |
| 5. Automation, AI and founder cockpit | Daily queues, permitted AI tools, policy execution, exceptions, spend and founder commands | Run a working week from one approved batch. Show every human interruption, its reason and its cost in minutes. |
| 6. Architecture, data and integrations | System boundaries, identity, APIs, events, consent, attribution, access, reliability and cost ledgers | Reconcile a product milestone to CRM and a provider receipt to a placement. Replay without duplicate counting or sending. |
| 7. Delivery, acceptance and operations | Build order, fixtures, real-account checks, rollout, rollback, incident owners and operating costs | Ship one vertical slice through the normal customer journey and recover from a failed channel and delayed product feed. |

The current acquisition intent governs this draft. Earlier estimates of 100 in a month or quarter are historical planning scenarios. Use the earlier [operating blueprint](IVAKUS_OPERATING_BLUEPRINT.md) for implementation alternatives and the [one-month plan](IVAKUS_ONE_MONTH_GROWTH_PLAN.md) for the original field hypothesis. Karthik’s December Growth OS v1.1 contributes editable assets, separate building/contact/opportunity records, stage-based messaging, ambassador attribution and AI cost controls. Unresolved alternatives remain decisions until an accountable owner accepts them.

## 1. Growth operating model

### 1.1 Business outcome and pilot boundary

Acquire small, independently managed Tirupati apartment buildings for the free core app. The planning ambition is 100 verified buildings. The operator configures the reporting horizon and daily capacity. No workflow should increase spend or send frequency to catch up with a target by itself. The first deployment must function with one executive, founder batch approval and little assistance from existing residents. Referrals are upside.

The opening offer is a guided demonstration of maintenance tracking. Show the resident’s view of flat dues and the committee’s review of payment evidence. A real committee can start setup immediately or request help. This is a testable commercial choice. Record reasons committees decline, especially duplicate bookkeeping. A verified setup can qualify even when the committee chose another available core workflow. The treasurer approves actual financial data inside the product. Spreadsheet-assisted opening balances, automated imports, deep-link continuation and fully instrumented verification all require product-side validation or development.

Acquisition ends at verified setup. The same operating system then enrols the building in the Chapter 4 adoption and retention workflows. The founder should also see verified setups with zero subsequent resident participation, subject to complete data. This prevents incentives to create empty societies while keeping setup, use and retention independently measurable. Discover remains a future commercial track.

### 1.2 Count people, buildings and opportunities correctly

| Record or milestone | Evidence required | Counting consequence |
|---|---|---|
| Prospect | An identifiable physical building, locality, source and owner or intake queue | A place to prospect. A gate visit or printed card alone creates no lead. |
| Enquiry / touch | Inbound request or recorded interaction with time, source, route code if available and outcome | Multiple touches may lead to one building. Preserve anonymous traffic separately. |
| Building lead | Identifiable building plus a person who requested information or agreed to follow-up, with permitted channel and purpose recorded | One new building lead per canonical building for pilot reporting. Count further contacts as contacts. |
| Qualified opportunity | Confirmed in-scope building, relevant need and access to someone who can decide. Capture decision-maker role, timing or unknown timing, and next step | An interested resident without committee access gets a shareable link. Qualification can occur later. |
| Setup started | Committee initiates creation of the real apartment community with evidence from the product or a verified handoff pending reconciliation | A click on “Create” records intent only. Distinguish creating a building from joining one. |
| Verified onboarded | One canonical building linked to the real product community, authorised committee owner, flat setup saved and a tested invite path. Evidence timestamp and source for each check | Count once at completion. Demo communities, fixtures, duplicate spaces and pre-pilot buildings are excluded from new acquisitions. |
| Assisted / self-serve | Record the type and duration of staff assistance from enquiry through verification | A synchronous sales or setup intervention makes the route assisted. Automated help alone is self-serve. Attribute field sourcing separately from assistance during setup. |

A shared phone number can belong to a manager representing several buildings. A resident, secretary and treasurer can represent one building. Match by multiple evidence fields and let the executive resolve ambiguous cases. Preserve original contacts, consent history, attribution and prior IDs on a merge. Escalate multi-block complexes to Karthik and the business owner if a physical building cannot be mapped unambiguously. The raw report must reconcile the opening baseline, newly verified IDs, reversals, duplicates and closing total.

### 1.3 Division of labour

| Owner | Owns | What reaches them |
|---|---|---|
| Founder | Objective, eligible localities, budget, external campaign authority and material policy changes | A weekly decision packet with exact assets, variants, recipients or eligibility boundaries, media account, limits, dates, prior outcomes and changes. Urgent interruptions for unresolved financial, privacy or material brand decisions. |
| Executive | New building discovery, relationship development, requested conversations, identity disputes and assisted setup | A route and appointment list sized to available hours. Each exception includes last action, reason, evidence, contact permission, due time and desired outcome. |
| Content / Telugu reviewer | Product fidelity and final local-language meaning | New claims, translations, rendered text and pronunciation. A named founder or executive may cover this role. Charge their time explicitly. Reuse an approved revision within its approved scope. |
| Rules worker | Scheduling, qualification evidence checks, deduplication keys, reminders, pre-send checks, KPI computation and reconciliation | Trigger, policy version, input evidence and deterministic outcome in the audit trail. |
| AI service | Drafting, translating, selecting relevant approved explanations, extracting field notes and summarising blockers | Only the approved sources and minimum necessary context. Open-ended answers with uncertain facts become a help request. No direct billing, publishing or stage-changing credentials. |
| Committee / product owner | Committee authorises the building, verifies setup and controls actual financial entries. Product owner supplies authoritative evidence. | Secure product actions or scoped verification requests. A CRM operator cannot edit a product fact to satisfy a sales target. |
| Karthik | Connector access, product contracts, monitoring and recovery | Technical exceptions such as stale product data, credential expiry or ambiguous send receipt. Business users see the affected capability and fallback. |

### 1.4 Daily operations versus a building’s elapsed time

A building can spend a week awaiting a committee meeting. Its next action belongs on the meeting date. The daily cockpit combines due work from many buildings with fresh prospecting. A waiting building should neither generate daily reminders nor disappear from the forecast.

| Cadence | System prepares or executes | Human decision and recorded output |
|---|---|---|
| Weekly planning | Calculate unserved localities, bookings, stalled stages, cost and founder/rep minutes. Turn repeated objections and missing assets into draft briefs. Present finite publication slots and follow-up rules. | Founder approves, amends or rejects the batch. If approval lapses, stop affected external actions and continue authorised internal work. |
| Start of selling day | Show feed freshness, promised calls first, upcoming setups, oldest qualified leads, then a clustered field route. Reserve buffers for support, transit and review. | Executive confirms availability and can reorder with a reason. Record lost capacity and release unbooked slots to prospecting. |
| During the day | Respond to inbound enquiries, run approved demos, serve booking availability and record evidence. Cancel stale reminders after replies, bookings, onboarding or withdrawal. | Executive handles people who ask for help or face a concrete obstacle. Records one outcome by voice or form. Review uncertain AI extractions before a material change. |
| End of day | Show new leads and stage entries, overdue commitments, spend, failed handoffs and tomorrow’s route. Generate a brief even when activity is zero. | Executive resolves missing outcomes. Founder can read the digest on demand. Routine stage or post updates do not require the founder. |

**Illustrative starting load.** Plan eight field attempts, four promised follow-ups and up to two assisted demos and two setups per selling day. Sample time budget: 150 minutes for clustered prospecting including normal travel, 40 for follow-ups, 40 for demos, 60 for setups, 40 for inbound exceptions and 30 for notes/review = 360 minutes. These are planning inputs, independent of conversion. A long visit consumes actual minutes and reduces the remaining slots. Never overbook simultaneous demo and setup slots assigned to the same person.

Start with a hypothesis of six distinct building leads per selling day across paid, organic/web and field combined. Five days provide a capacity check, not necessarily mature conversion rates. For illustration, six leads × 22 days × 25% eventual onboarding yields 33 buildings once those cohorts mature. Reaching 100 at those assumptions takes about 67 selling days before allowing for conversion lag. Show changes in required capacity explicitly instead of turning an ambition into an unsupported daily quota.

### 1.5 Configuration and authority

Use typed, scoped settings with validation. Each policy has an owner, version, effective time, status and change reason. Allow a dry-run against recent redacted cases showing who would have received a message, been skipped or been escalated. Launch settings in shadow mode first where possible. Capture the policy version used for every decision. Scheduled sends must still satisfy current permission and any tighter current limits.

| Setting | Adjustable by | Example or launch behaviour |
|---|---|---|
| Geography, eligibility, campaign offer and language | Founder | Tirupati locality allowlist, 15–75 flats, Telugu/English, Money workflow. Unknown size can enter intake and awaits qualification. |
| Channels, content, cadence, spend and destinations | Founder or scoped delegate | Opt-in direct sequence, one bounded unanswered reminder as a starting proposal. Explicit visitor-requested follow-up date overrides default timing within valid permission. Funding limits require a positive approved amount. |
| Coverage hours, capacity, route and appointments | Executive within approved capacity | Local time and working days, absence cover and slot length. Offer the next real slot, including remote assistance if available. |
| Qualification rules, stage labels and hold/loss reasons | Growth owner | Stage labels may change. Canonical reporting milestones keep versioned definitions so historical cohorts remain comparable. |
| Prompts, languages, model vendor and price card | Karthik with content owner | Local voice quality, factuality, schema and cost evaluated before release. Budget exhaustion triggers approved static material or human handoff. |
| Integration and dispatch permissions | Karthik verifies access, founder enables business use | Default off until a test on an owned or consenting account succeeds. Separate live and fixture data. |

Invariants enforced outside editable prompts: verified setup requires product evidence or an approved reconciliation process. Opt-outs supersede schedules. The approved sender, purpose, content and spend bound execution. Deny an unrecognised tool action. No raw payment proof, personal dues or resident roster enters marketing prompts. A config rollback restores earlier settings for future work and leaves past approvals, costs and actions auditable.

### 1.6 Measures that drive decisions

Use first-entry cohorts, event timestamps, local reporting dates and a visible source cut-off. Show numerator, denominator and age beside each conversion. Report missing or incomplete data as unknown. Report rep and founder minutes including work on opportunities that do not close.

| Decision | Measure | Action it supports |
|---|---|---|
| Where should we prospect next? | Verified eligible buildings visited, two-way contacts, qualified opportunities and verified setups per locality and field hour | Rework routing or stop a low-yield source. Distinguish inaccessible committees from poor fit. |
| Which ads deserve another budget? | Cash spend / verified buildings by acquisition cohort, and qualified leads per rupee before setup cohorts mature | Cap or shift spend after checking duplication, lag and attribution coverage. Preserve unattributed entries and assisted touches. |
| Does the demo earn its cost? | Comparable cohorts receiving static or interactive demos, subsequent setup starts, verified setups, rep minutes and provider costs | Keep the lower-effort route when its outcomes are equivalent. Log assignment and inbound intent to interpret selection bias. |
| Is automation actually saving labour? | Founder minutes per weekly batch, routine interventions per placement, executive minutes per verified building and AI cost per approved used asset | Inspect the highest-cost repeated intervention before adding another agent. |
| Are signups meaningful? | Verified setups, subsequent participating households, repeated activity and coverage by building size | Handoff to adoption owner. Never add resident joins or prior societies to new-building acquisition totals. |

Campaign tags show associations. Field introductions, an ad click and an assisted setup can all contribute to one acquisition. Assign one primary sourced building, preserve all supported assists and reconcile campaign spend once. Where feasible, test incremental effects with comparable assignment or staggered rollout. A study comparing observational methods with randomized Facebook campaigns found substantial measurement discrepancies. Use that evidence to justify maintaining comparison groups, not to import a conversion forecast. [Gordon et al., Marketing Science](https://www.kellogg.northwestern.edu/academics-research/research/detail/2019/a-comparison-of-approaches-to-advertising-measurement-evidence-from/)

## 2. Acquisition playbooks

### 2.1 Shared journey and transition contract

| Stage / disposition | Entrance evidence | System action and clock | Exit or exception |
|---|---|---|---|
| Identified | Valid location or independently sourced prospect | Check aliases, assign locality/route. For a physical building without permission, plan a visit. | Two-way conversation or qualifying inbound request. Record unsuccessful attempts as activities. |
| Contacted | Actual reply or conversation | Ask role, need, building and permission for next contact. Offer a public demo without demanding details first. | Qualified, referred to committee, deferred, declined or unreachable. |
| Qualified | Building fits, need exists, committee access confirmed | Offer self-setup, demo or a dated call in the same session. | Evaluating or setup initiated directly. A determined committee can skip a demo. |
| Evaluating | Demo interaction, decision discussion or verified shared committee request | Save the relevant concern, next decision date and agreed contact. A demo booking and a held demo are different activities. | Start setup, wait until requested date, or close with evidence. |
| Setup in progress | Product-confirmed creation underway or reviewable handoff awaiting product evidence | Guide to the incomplete step. Mark missing evidence separately. | Completed verification, blocked, abandoned or corrected. |
| Verified onboarded | All Chapter 1 verification evidence present | Close acquisition work, cancel sales nudges, count the building once and open adoption handoff. | Correct invalid linkage through audited review. Subsequent contact or reactivation does not create another acquisition. |

Deferred requires a reason and review date. Lost, invalid, merged and out-of-segment each carry a distinct reason. A reopened case retains contact preferences and history. A staff change or unanswered WhatsApp message cannot by itself reverse a stage. When two contacts disagree on authority, hold the building decision, continue public demo access and assign a review.

### 2.2 Source-specific lead generation

Each approved placement carries a campaign, creative revision, locality, channel, destination and attribution code. Keep personal identifiers out of URLs. The destination must work without installing a tracking cookie or completing a sales call. If individual attribution is unavailable, preserve aggregate channel results and label the building source unknown or self-reported.

| Route | Production, distribution and first response | Branch, ownership and result |
|---|---|---|
| Paid Meta → WhatsApp | Studio prepares two approved Money angles from the same synthetic demo. Founder sets spend and audience. Ad opens a conversation. On the user's first message, the assistant answers the expressed question and offers a role-specific tour or setup. | Identify the building before counting a lead. Record authorised follow-up separately. A resident can forward a public link. Test affordable cost per qualified committee and verified setup. |
| Paid Meta → website | Same creative, catchment and offer, different destination. Website explains the free core offer, shows the real workflow, and offers self-setup, help or share. Persist an enquiry before confirming receipt. | Carry a scoped handoff token into product where verified to work. Cross-device fallback uses a short non-identifying code or confirmed manual reconciliation. Founder compares verified outcomes and rep minutes against WhatsApp. |
| Existing install campaigns | Keep a separately capped comparison if approved. Track impression/click where available, install, sign-in, create versus join intent, creation start and verified setup at the source that owns the event. | A resident install can be valuable without acquiring a new building. If tracking breaks between install and create, label measurement incomplete and diagnose before increasing spend. |
| Instagram, Facebook, YouTube and website discovery | Produce an indexed website lesson answering a real objection, embed a full walkthrough, cut short variants and publish to approved owned accounts. Each variant has one next action and a trackable destination supported by that placement. | First-party enquiry and demo links feed CRM. Count one building across several visits. An opt-in captures permitted purpose. Where a platform cannot report a click or a production publisher is pending, mark coverage and use an owned route. |
| Direct WhatsApp or telephone enquiry | Identify what the person needs. Separate an existing resident’s support request from new-building intent. Offer language choice and human contact. For an incoming phone call the rep records the outcome once. | If someone asks on behalf of another committee, give them a public forward link. The referred person can initiate contact. Only eligible outbound messages go to the dispatcher. |
| Field executive → QR / conversation | System proposes a short route based on due visits and source-verified prospects. Carry the approved card or phone demo. Ask who handles maintenance, whether they want a follow-up and when the committee decides. On departure dictate factual outcome and agreed next action. | AI proposes structured fields, rep accepts uncertain matches and material commitments. A route QR links subsequent interest. A QR left at a gate is an attempt. A willing treasurer can begin self-setup and keep field source credit. |
| Ambassador, partner, clinic or voluntary referral | Give the host a scoped public link or event code, a verified example and time slots. Host voluntarily distributes it. Participants choose to identify their own building and follow-up preference. | Dedupe existing opportunities, retain host attribution and flag possible incentive conflicts. Expenses or rewards need separate founder-approved rules. The launch plan assumes zero referral volume until measured. |

**Website prerequisite.** The workspace’s enquiry form currently simulates success after a timer. First deploy a validated write-only intake path with abuse protection, idempotent submission ID and receipt. Verify an actual test enquiry appears in the correct CRM queue before spending on traffic. Separate calls to action for “Create my building”, “Join my existing building” and “Talk to us”. Record which was chosen. [Current form](src/pages/ContactSalesPage.tsx)

### 2.3 Communication policy by trigger

| Trigger | Content and timing | Stop or transfer condition |
|---|---|---|
| Visitor initiates contact | Answer the question immediately where channel rules permit. Use the approved explanation and offer the next relevant action. Acknowledge an outage honestly and preserve the request. | Opt-out stops optional sends. A request for a human creates an owned task with due time inside staffed hours. |
| Resident wants committee approval | Generate a forwardable public demonstration of the selected workflow. It contains no prospect’s phone, account data or private discussion. | Do not request a third party’s number to add them automatically. A committee member can open anonymously and request help themselves. |
| Prospect consents to follow-up but gives no date | Queue one proposed reminder after two working days in the chosen language if still eligible. Preview the approved exact template or allowed variables. | Suppress on reply pending classification, booking, setup, withdrawal, expiry or an unresolved delivery status. Silence after the reminder closes the sequence. |
| Committee gives a date | Store date, timezone, purpose, channel and owner. Replace the generic reminder with the promised action. Offer confirmed times only from live capacity. | Date change cancels the old job. A missed meeting offers one permitted alternative or defers to a specified date. |
| Committee requests a live demo | Send confirmed slot and a relevant preview. Hand the executive a concise brief with building, role, question and previous material. | On held/no-show/cancelled outcome, recalculate the next step. A booking never counts as a held demo. |
| Product setup starts | Suppress generic sales prompts. Provide the exact step or existing product help. On verified completion, close the opportunity automatically when evidence is sufficient. | Stale telemetry creates a technical check. A genuine blocker after the configured grace period creates one support item. A real-money dispute goes to the authorised committee. |

Meta’s policy requires appropriate permission for business messaging, approved templates for business-initiated conversations and for replies outside the applicable service window, and a human escalation route for automated replies. Encode these as channel constraints with a last-reviewed date. A founder approval cannot waive them. Champions can choose to forward the public link themselves. The published Groups API describes eligibility and an eight-person limit for groups created with that API. Existing residents’ groups remain outside the acquisition dispatcher. [WhatsApp Business Messaging Policy](https://business.whatsapp.com/policy) · [Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups)

### 2.4 Three end-to-end rehearsals for founder review

**Journey A · Digital, self-serve, after hours.** At 9:20 p.m. a treasurer clicks a Telugu ad, tries the sample payment review and asks whether households can continue paying outside Ivakus. The assistant answers from the approved Money facts and demonstrates recording proof and committee review. The treasurer chooses “Create my building”. Preserve the campaign reference through sign-in where supported. Product verifies the committee role, saves flats and confirms a working invite path. Growth matches the new community and closes the opportunity. If the visitor never gave permission for promotional messages, no promotional sequence starts. **Pass:** one attributed or honestly unattributed acquisition, zero mandatory staff contact, a complete evidence trail and no duplicate when the event repeats.

**Journey B · Field source, several decision-makers.** On Tuesday a rep reaches a resident, who voluntarily takes a route-coded demo card. The visit counts as an attempt. On Wednesday the secretary enquires, confirms building identity and asks for a callback after Sunday’s meeting. The resident and secretary remain distinct contacts; consent belongs to the secretary for that callback. The interface displays the field touch, the inbound reply and any uncertainty about the match. The system cancels the generic day-two nudge. On Monday the executive receives a brief and calls once. The committee accepts and self-completes setup. **Pass:** one building, original field attribution when supported, one promised call, no weekend chase and a recorded assisted decision.

**Journey C · Stalled cross-device setup.** A committee member requests help via the website, begins creating a community on a different phone and stops at flat setup. A growth event is delayed. The worker first checks the completeness timestamp of the product feed. If incomplete, it alerts technical operations and holds outreach. Once reconciled, a real incomplete step can trigger one consented help message or an internal task. The rep learns the opening figures are disputed. Defer the Money launch and refer the figures to the treasurer. If basic community setup is otherwise valid, report community acquisition and Money readiness separately. **Pass:** no duplicate building or premature recovery prompt, no invented balance, and an explicit owner for the unresolved issue.

### 2.5 Failure and exception ownership

| Symptom | System response | Owner and release condition |
|---|---|---|
| Provider times out after accepting a send | Reserve one logical send ID, mark uncertain and reconcile against native receipts before retry. | Karthik or delegated operator resolves the receipt. |
| Person opts out while a batch is queued | Write suppression immediately, cancel eligible pending sends and recheck at dispatch. | Re-consent requires fresh evidence for that person and purpose. |
| AI cannot answer a Telugu question from verified facts | Return a short acknowledgement and offer human help. Log a redacted content gap. | Reviewer can approve a new fact or lesson for future cases. |
| Executive is fully booked | Self-service stays available. Offer next available slot, coalesce eligible group sessions and flag capacity. | Executive updates availability. Founder decides whether to reduce acquisition spend. |
| Content changes after approval | Create a new revision, invalidate affected future placements and show already published copies. | Authorised reviewer approves the changed placement before rescheduling. |
| Duplicate or incorrect community link | Quarantine disputed acquisition and retain provisional evidence. | Named owner resolves identity and recomputes affected periods. |
| Public form or publisher unavailable | Disable affected ad destination or placement, preserve unsent work and expose outage. | Owned end-to-end probe and receipt restore capability. Manual fallback effort is measured. |

### 2.6 Experiments and operating decisions

Start with the same Money workflow, catchment and offer for web and WhatsApp routes. Set the experiment unit, eligible dates, spend ceiling, attribution method, minimum observation window and stop rule before launch. Where practical assign comparison cohorts consistently and record crossovers. With few buildings, read the counts and individual failure reasons alongside rates. Do not extrapolate a winner from one large society or a day of clicks.

The weekly packet should answer: Which route produces more verified buildings per rupee and executive hour? Which step loses the most qualified buildings? Which uncertainty would justify the next week’s spend? If enquiries are high and qualified leads low, change the audience or ask. If qualification is strong and setup weak, spend the next iteration on decision or setup friction. If telemetry is broken, repair the evidence chain before declaring a commercial result.

<a id="studio"></a>

## 3. Marketing Studio and brand library

**Deliverable.** Give one reviewer a production desk that can take a field objection on Tuesday, turn it into reviewed Telugu and English material, place that material into a bounded campaign, and account for every public copy. Support acquisition, onboarding education and retention as separate objectives. A clinic invitation and an existing resident’s help lesson have different audiences, permissions and success measures.

### 3.1 Screens and commands

| Screen | Inputs and primary action | Result, rejection or empty state |
|---|---|---|
| Editorial inbox | New sales objection, unanswered demo question, upcoming maintenance cycle, expiring creative, underperforming placement, or founder brief. Group similar entries with evidence links. Select “Commission”, “Reuse” or “Dismiss”. | One brief per selected need. Show existing matching assets before commissioning. With no eligible evidence, propose an evergreen slot from approved topics or leave a visible gap. |
| Campaign planner | Select outcome, catchment, eligible role, offer, channels, language, budget ceiling, publication window, landing page, booking capacity and comparison arm. | Preview slots and required variants. Missing rights, disabled channel, expired offer, missing tracking or no tested destination blocks the affected slot. Other eligible slots can proceed. |
| Brand library | Search by need, lifecycle step, role, language, screen, feature, format, source, rights, expiry, status and performance. Browse master and derivatives together. | One canonical master ID with revision history, reusable editable sources, approved renders, live placements and usage counts. Archive hides from new briefs while historical results remain accessible. |
| Production desk | Select a source capture, template and brief. Edit text, layers, logo, image, subtitle timing, narration and crop. Regenerate selected components. | Changing Telugu copy regenerates the Telugu variant and its previews. Independent English assets keep their review state. Replacing the source screenshot marks all descendants as needing review. |
| Approval tray | Review final rendered asset, audio, caption, CTA, landing URL, audience, schedule, cost ceiling, claim evidence and changes from previous revision. | Approve exact revisions and placements, approve a subset, return with reason, expire or withdraw. A click on a thumbnail alone never approves an entire campaign. |
| Calendar and results | View by locality, date, channel, objective and owner. Drill from “Published” to native URL, actual time, provider receipt and downstream evidence. | Distinguish scheduled, accepted, visible, rejected, uncertain and cancelled. An accepted upload may still be private or processing. Missing analytics show unknown. |

### 3.2 Library records and numbering

Allocate an immutable internal UUID and a readable sequence such as IVK-0042 on first save. Never recycle an archived number. Use separate dimensions for format, language and revision. Example: master IVK-0042, Telugu vertical video variant TE-VERT, revision 3. A normalised relation carries the linkage so changing a display name never breaks references. The enrolled campaign points to revision 3 explicitly.

| Record | Required information | Enforced relationship |
|---|---|---|
| Brand profile | Logo family, colours, fonts with Telugu glyph coverage, pronunciations, tone, terminology, release scope and custodian | Versioned brand profile referenced by every brief and render. |
| Claim | Wording, source release/screen, availability, applicable role, reviewer, last verification and expiry | “Payment proof awaits committee confirmation” is allowed with evidence. “Ivakus transfers money” stays blocked without release evidence. Feature-retirement invalidates affected placements awaiting dispatch. |
| Source asset | Original file, type (actual capture, licensed image, illustration, voice, template), owner, rights scope, expiry, source commit or consent evidence | Raw materials stored privately. Test fixtures only for product captures. Preserve master source even when public derivative expires, subject to retention and rights. |
| Master and variant | Objective, audience, lifecycle, CTA, asset family, locale, layout, target surface, source IDs, editable project, prompt/model and cost | Many derivatives from one master; multiple masters may use one source. Each output has a hash and immutable revision. A delivered ad/published lesson keeps its own snapshot. |
| Placement | Campaign, variant revision, destination, channel/account, schedule, tracking key, approval, visibility and outcome | Multiple postings of one variant retain separate receipts. Recognise reused assets without counting each resize as a new editorial idea. |

### 3.3 Weekly production recipe

1. **Select a business need.** For a sales objection, show count of distinct buildings asking it, representative redacted wording, affected stage and any existing answer. For retention, show affected mature cohorts and missing action. The planner ranks by repetition, importance and available capacity. Founder or marketing owner can pin or dismiss any suggestion.
2. **Write the brief.** Store one intended reader, their current belief, the single action wanted, evidence required, how the action is measured, distribution date and stop condition. Example: treasurers hesitate because they believe a screenshot automatically approves a payment. Desired action: finish the review demonstration and start committee evaluation.
3. **Retrieve evidence.** Retrieve only approved facts, synthetic product captures and rights-cleared material for the release. Attach exact source IDs to claims. If a necessary screen has changed, generate a capture task using the existing marketing kit. No generated approximation may be presented as the product interface.
4. **Produce an editable master.** A provider-neutral text adapter (candidate Gemini) returns hook, script, shot list, claim IDs, CTA, languages and unresolved questions. Lock product screenshot regions. A template renderer adds logo, typography, subtitles and tracked QR. Use generative media for non-product illustrations where the brief justifies it. Compare to the lower-cost template before incurring another render.
5. **Localise and verify.** Generate Telugu meaning and pronunciation from approved vocabulary, preserve exact interface labels in the relevant release language, check line breaks on a phone and listen to the final audio. A fluent named reviewer signs off unfamiliar language. Bake accessibility checks into the review: captions on silent video, adequate contrast, QR and links tested from the actual export.
6. **Distribute.** Split the master by channel purpose. An Instagram clip demonstrates one decision, YouTube answers the full question, the website provides the interactive action, and a WhatsApp response serves a person who asked. Publication on multiple surfaces requires approved placement records. Make the owner and due date of any native fallback visible.
7. **Learn and revise.** Attach qualified committees, verified setups, help completion or repeat-use outcomes to the originating campaign when evidence permits. Record denominator, cost, lag and time spent by reviewers. High views plus low qualified starts creates a brief to change offer or audience. Do not treat an unobserved downstream event as a failed asset when the product feed is incomplete.

### 3.4 Worked production order | “Who confirms my payment?”

| Deliverable | Production instruction | Release evidence |
|---|---|---|
| Master walkthrough | Open with a fictional flat’s maintenance question. Show resident submitting synthetic proof, then switch to an authorised committee view. End on the confirmation step and resulting register state. Use a prepared fixture with matching amounts. | Product reviewer confirms screens, roles, action order and current release. No real account, address or receipt is visible. |
| Telugu vertical clip | One question, two role-labelled shots, readable captions, closing committee-demo CTA. Make a silent preview and voice version from the same source. | Reviewer plays final render on a narrow phone and scans CTA. |
| Website lesson | Stable slug, language selector, full video, accessible text steps, “Try as treasurer”, “Start my building” and “Join existing building”. Use synthetic data for the demo. | Published URL returns the reviewed revision, loads on mobile, distinguishes join/create and records a test enquiry. Previous revision can be restored. |
| Paid ad variants | Test resident-question opening against treasurer-workload opening within the same catchment and offer. Preserve separate placement codes. | Founder sees both previews, audience and cumulative spend cap. No inferred performance or time-saving guarantees in the copy. |
| WhatsApp reply / field kit | Short answer with link directly to the relevant scene or lesson. Field QR uses a route or host code without identifiers. | Approved purpose, locale, consent/eligibility and final URL verified. Printed QR opens a public page even if the product app is absent. |

**Production acceptance.** Given a published English video, a Telugu Reel and a queued ad derived from the same capture, mark the source obsolete. The library lists all three and their owners. The queued ad is held, the published copies get replacement or withdrawal tasks, previous receipts remain visible, and a replacement revision requires new approval. If the model provider fails, the reviewer can finish from an approved template.

### 3.5 Release, distribution and the website

**An example week the system must be able to execute.** The entries below are pilot defaults for an owned catchment. The founder can change slot counts, locales and staffed availability without commissioning new code.

| Slot | Asset and destination | Required evidence by the next morning |
|---|---|---|
| Monday | Publish the reviewed Money lesson on the website before activating any paid placement that points to it. Send an internal test enquiry. | Correct public revision, working CTA on a phone, one owned CRM receipt, rendering and enquiry health green. |
| Tuesday | Release two paid creative variants to an approved audience and one Instagram or Facebook cut from the master. Use different placement codes. | Spend and receipts against the same approved overall ceiling. Distinguish demo starts, joins of existing societies and actual committee enquiries. |
| Wednesday | Use the full clip for self-service demos. Enrol only enquirers who asked for follow-up. Give the rep a printable QR to the same lesson for the assigned route. | One contact cannot receive duplicate follow-ups after scanning the QR and responding to the ad. Field and digital touches are retained separately. |
| Thursday | Review unresolved questions from facilities, setup and Money prospects. Commission at most the number of new variants the reviewer can clear. | Each brief points to distinct affected buildings, a missing approved answer and a named reviewer. Existing answers are reused. |
| Friday | Compile placement costs, committee outcomes, adoption of recently launched cohorts and hours spent. Propose next week's calendar with reasons, complete revisions and financial exposure. | The founder can approve the next batch in one sitting, pause a losing route, leave a gap deliberately or request one revision. Nothing overdue is silently marked posted. |

If the founder is unavailable, execute only already approved, still-valid actions. Route an expiring batch to an actively delegated approver when eligible. Internal prospecting, inbound help within policy and product verification continue. Show unfilled slots and the earliest date at which distribution will stop.

Use a lightweight content store for site lessons: slug, locales, canonical URL, preview key, blocks, metadata, image alt text, embedded approved media, CTA destination, claim references and published revision. The website reads published revisions only. Preserve incoming placement IDs across internal navigation under applicable privacy choices. A visitor can open the lesson without surrendering their contact details. An enquiry succeeds only after durable storage. A CMS outage must not convert “submitted” into a success message.

Implement separate publisher capabilities for owned organic social, paid campaigns, site content and video. Store connection owner, scopes, token expiry, supported formats, test date and disabled reason. A launch checklist verifies the eligible accounts, final destination and available budget. If paid account administration is unavailable, offer a tagged existing campaign with externally managed spend and label that limit in the cockpit. Consolidate provider invoices and internal usage before declaring cost per building. [Product terminology](MARKETING_CONTEXT.md) · [Capture and render workflow](marketing-kit/README.md)

<a id="lifecycle"></a>

## 4. Sales CRM, onboarding and customer lifecycle

### 4.1 Operator screens and transaction behaviour

| Screen | Executive or committee action | Persisted result |
|---|---|---|
| Today / Route | Confirm available time, accept assigned buildings, group by locality and choose next visit. Overdue promises, appointments and help requests sort first. | A task has a responsible person, due time, reason and completion evidence. Reassignment transfers open tasks without rewriting history. If connectivity fails, show unsaved status and allow retry with the same command ID. |
| Building profile | Inspect location, segment, verified role history, source, timeline, consent, objections, demo activity, open work, setup and adoption. | One canonical building may have multiple opportunities over time. Allow only one open acquisition opportunity for that building and scope. Separate a contact who changed buildings from the previous building’s consent. |
| Pipeline | Advance from evidence, skip an optional demo, cancel a meeting, mark lost/deferred, reopen, or flag a duplicate. | Stage change records previous stage, evidence, actor, occurrence time and reason. Concurrent edits are checked against a record version. Review a conflict before retry. Duplicate merges preserve first-source attribution and distinct contact histories. |
| Inbound desk | Triage Telugu/English enquiries, support, vendor interest, opt-outs and acquisition. Offer a suggested response, human transfer or relevant demo. | A reply holds pending generic reminders until resolved. Capture preferred language and contact purpose. Ambiguous contact match stays private in a scoped review queue. |
| Booking and field outcome | Offer times against real staff availability, including group clinics. Executive records a short voice note or structured outcome after a visit. | A single appointment per confirmed slot or clinic seat. Handle reschedule and cancel atomically with reminders. Distinguish booked, attended, no-show and cancelled. Review AI-extracted commitments before sending them externally. |
| Self-service demo | Visitor chooses resident or committee role, tries a synthetic workflow and may request help or start setup at any time. | Record route and interaction category, language and CTA if permitted. Avoid forced contact capture. Answer from approved source IDs and hand off uncertain or sensitive questions. |
| Verification and recovery | Show the four completion checks, community match, last complete product watermark, previous corrections and owner. | A verified setup cancels acquisition nudges. A missing event is pending. A wrong match reverses the affected attribution and counts under an audited correction. |

### 4.2 Resident onboarding starts with a prepared building

On verified apartment setup, assign a launch owner (usually committee champion) and record its chosen real use case, operating rhythm, language, expected resident denominator and reliability, invite mode and first relevant date. Choose Money only when facts in the product are ready for the resident to see. If maintenance figures are disputed, postpone that journey and let the committee choose a genuine alternative. Keep “building acquired”, “Money ready” and “residents participating” independent.

The post-setup screen gives the champion a tested invitation, short role-specific instructions, a shareable public help link and a preview of what a resident sees. The champion shares voluntarily to the building group. A direct marketing message to every resident is never a consequence of committee approval. Keep the actual invite credential separate from a public campaign QR; scope it to the correct community and use product-side revocation and expiry.

| Lifecycle state | Evidence and clock | Action / owner | Successful exit and suppression |
|---|---|---|---|
| Ready to invite | Verified setup and a real first activity available | Worker prepares champion kit. Champion checks destination on a second device and confirms the first useful item. | Record shared link or individual invitations where measurable. Unknown group reach remains unknown. |
| Member joined | First verified, eligible membership in the building | In-product welcome offers one action specific to the use case. Use a mobile card or a short local-language tutorial. For externally delivered education, recheck purpose and permission. | Successful action cancels that lesson. A member who leaves receives no later building prompts. |
| Joined with no first action | Complete product data through the configured wait period | Offer one exact help opportunity or ask the champion about widespread friction. An isolated missing signal never justifies asking users for receipts or private records. | Support resolution, action, opt-out, member exit or sequence expiry. Escalate common failures once per building. |
| Activated | Meaningful action by an eligible verified member within seven days, measured from their own join time | Show appropriate next task when relevant. Avoid an automatic tour of all features. | Aggregate distinct participants and depth. Anonymous video views do not count as product use. |
| Returning | A later relevant action on a distinct day or next cycle | Allow self-service help. Ask a willing champion for a story or referral only after observed benefit and review. | Record repeat use and measure whether staff assistance was needed. |
| Declining or dormant | Comparable complete periods show loss of use, or an expected recurring workflow did not recur | Inspect coverage, seasonality, committee change, moved residents and app friction. Open one investigation per building and episode. | Close with cause, action, follow-up date and recovery evidence. Repeated inactivity alone cannot trigger repeated marketing. |

### 4.3 Education and retention playbooks

Pilot timings below are relative to a member join, a building launch or a due cycle as specified. Feature lessons use available product surfaces. When an in-app card, notification permission or deep link is unavailable, use an approved public help page with the exact tap path or a champion-led demonstration. Do not treat a not-yet-built product surface as an enabled channel.

| Trigger / audience | Actual material and action | Owner, timing and measure |
|---|---|---|
| New Money-ready building / treasurer | A synthetic split-screen lesson shows where a resident sees dues, how they submit proof, and where committee confirmation happens. Treasurer verifies flat mappings and readiness inside Ivakus before sending invitation. | Champion at setup. If the figures are not ready, record blocker and suppress Money education. Measure time to readiness separately from acquisition time. |
| First verified join / resident | A one-action welcome: navigate to the relevant existing item for this building. Offer a short voiced guide and a three-frame fallback. Support requests route privately to the correct person. | Product at join. Suppress after action. Measure first-value latency, joins with missing first activity and matured D7 activation. |
| Notice-based launch / residents | Champion posts a real building notice. Resident can open it and acknowledge it where appropriate. Ask before using a participant’s words or likeness in marketing. | Champion chooses date. Count acknowledgements and distinct participating households. A merely displayed notice is not an acknowledgement. |
| Collection cycle / existing residents and treasurer | Provide different lessons for “check my flat’s dues” and “review proof”. Link the help to the actual cycle and role. Never forward documents or payment details via the CRM. | Champion confirms cycle and accuracy. Track aggregate workflow completion at the next comparable cycle and support minutes. A monthly Money user can be healthy despite an inactive intervening week. |
| Existing Chat-active society | Ask the champion which recurring task creates duplicate work. If the next issue is finding an announcement, offer the Notices lesson when they have one to publish. | Operator handles a batch of eligible buildings. Measure subsequent use of the offered workflow and ongoing Chat participation. Stop if the champion declines. |
| Authorised committee role / document need | Short searchable guide to adding and retrieving an Apartment Document. Show synthetic data and current role-specific screens. | On request or verified eligible need. Restrict walkthrough audience for sensitive committee actions. Measure successful retrieval in a test or product-side eligible aggregate where available. |
| D7 building review | After seven days from setup, check whether the invite worked, anyone joined and the feed is complete. If several joined but remain inactive, wait until each join cohort has had its own D7 window. | Worker assigns “confirm feed”, “repair invite”, “help champion” or “healthy”. One task per building/review episode. No bulk message from a stale feed. |
| Returning / at-risk review | Use observed cadence, mature comparison window and eligible households. Ask the champion a single diagnostic question based on the recorded blocker. Offer the relevant lesson or a remote clinic. | Operator owns remediation. Stop on reply, refusal or resolution. Confirm recovery using product evidence in a later complete period. Log “unknown” if the reason is unverified. |
| Inactive society from before the pilot | Import opening baseline, permission status, former champion and available activity. If ownership/consent uncertain, restrict to internal reconciliation and new inbound help. | Assign lawful, purpose-appropriate contact only after verification. Recovered buildings count as reactivated, never newly acquired. |

### 4.4 Measurement contract

Use Monday–Sunday local weeks in Asia/Kolkata and UTC event timestamps. Store numerator, denominator, cohort, exclusions, freshness and definition version with every report. Keep acquisition, post-join activation, building depth and recurring-use metrics independent.

| Metric | Definition and exclusions | Handling edge cases |
|---|---|---|
| Registration penetration | Distinct current verified residents divided by estimated eligible residents as of the same date. Household penetration uses distinct joined flats / eligible flats. | Store denominator source, confidence, date and owner. Flat count is not resident count. Show unknown where population is missing. Flag apparent penetration above 100% for reconciliation. |
| D7 first value | Verified first joins with an eligible action during [joined_at, joined_at + 7 days) / verified first joins in the same fully observed cohort. Eligible first actions are defined per feature with source event and role. | Aggregate at building membership grain. For city-wide people, use a distinct count computed by product. Exclude test accounts, passive opens, staff and repeated membership joins. |
| Weekly active building | Pilot proposal: at least two distinct verified members take meaningful actions in each of two consecutive complete local weeks. Show distinct active flats as a depth measure when allowed. | If coverage is partial, mark pending. Store first-active milestone and current health separately. Offer cycle-based retention for monthly workflows. |
| W+4 retention and recovery | Among buildings meeting the active definition in reference week W with complete observation through W+4, share meeting the definition at W+4. For a collection cohort, also show a subsequent complete comparable cycle. | Display immature and missing cohorts. Reactivation means a previously active building again meets its rule after a recorded inactive period. Always display absolute counts beside percentages. |
| Cost per retained building | Actual attributable campaign cash plus allocated executive/reviewer/AI/field costs for an acquisition cohort, divided by that cohort’s unique retained buildings at a named horizon. | Include unsuccessful efforts. Allocate each cost once. Report cash and loaded cost views, unknown attribution and zero-denominator spend. |

**Acceptance fixture.** Seven residents join across three eligible pilot flats on different days. Two take an action within D7, one acts exactly at +7 days, and one is seen only in an external tutorial. With all seven windows mature, D7 = 2/7. If one qualifying action arrives late, update the original cohort by event time, close any now-incorrect help task and retain the correction history. If 18 distinct flats have participating members out of 40 eligible flats, display household penetration of 45%. Without a known resident population do not show 45% resident penetration.

**Retention decision fixture for the founder.** Twelve buildings were active in reference week W. At W+4, ten have complete data, seven of those ten still meet the active rule, and two buildings have incomplete coverage. Show **7/10 retained (70%), two pending**, with seven confirmed retained out of the original twelve. Do not show 7/12 as a final rate. If cash acquisition spend for the entire comparable cohort was ₹14,000, seven retained so far gives a provisional ₹2,000 per confirmed retained building. Show the unresolved exposure and finalise cohort economics only when the observation policy permits. A building recovered the following month is reported as reactivated, preserving its original retention result.

### 4.5 Later commercial lifecycle | Discover

Keep this capability disabled until the product team confirms rollout, eligible audiences and a testable event contract. Before launch, record willing vendor interviews, category, service radius and expressed demand as research. Never advertise a gated feature as generally available.

Resident path: eligible exposure → qualified interaction (save, enquiry or other agreed event) → confirmed individual purchase/subscription → use → renewal, cancellation or refund. Vendor path: verified prospect → registration → approved listing → publication → paid promotion or service → renewal. Treat vendor and resident as separate commercial subjects even if the same person performs both roles. The apartment remains a free customer throughout.

Require a payment provider reference, amount, currency, event type, payer class, settlement status and original transaction on refunds. Finance owns recognised revenue, tax and allocations. Report monthly attributable Discover revenue / distinct active apartments, revenue / registered residents and revenue / active residents separately. Report vendor revenue without a defensible building link in an unallocated bucket. Distinguish recurring revenue from one-off listings. A listing view cannot create paid status, and a renewal reminder must stop after cancellation or expiry. The founder sets any ₹20–₹200 test offer as a versioned hypothesis with terms and dates. Only reconcile live payments when the commercial capability is released.

<a id="automation"></a>

## 5. Automation, AI and the founder cockpit

### 5.1 A configurable workflow has an executable contract

Author workflows as typed records validated by the server. The initial editor offers approved trigger, condition, action and exit types. Operators change timing, locality and recipients without scripting. New tool privileges, new event schemas and new destinations require engineering review. Store name, owner, purpose, actor scope, trigger, subject grain, condition tree, delay/clock, action, approval policy, exit list, idempotency key, spend ceiling, fallback, metrics and version. Require a terminal path and bounded attempts before activation.

Use the lifecycle Draft → Simulated → Approved → Active → Paused → Retired. Simulate against sandbox fixtures and redacted historical rows. Show the number eligible, excluded with reason, messages per recipient, maximum projected spend, oldest/newest qualifying date and staffing demand. A new rule version applies prospectively by default. Migrating existing waiting jobs requires a bulk preview of cancellations, replacements and cost. Deactivation cancels queued external work and preserves evidence of provider-accepted work.

**Example rule stored by the editor.** The action below is internal so the workflow can run without a per-building founder decision. Each later external message passes a separate policy and dispatch check.

~~~yaml
name: verify_launch_invites
version: 1
trigger: apartment.onboarded
subject: verified_community
delay: {value: 7, unit: local_calendar_days, clock: building_setup}
requires: [active_community_link, onboarding_still_valid]
branches:
  - when: coverage_incomplete
    action: upsert_product_reconciliation_task
    owner: product_operations
  - when: complete_coverage_and_zero_joins
    action: upsert_invite_support_task
    owner: assigned_executive
  - when: complete_coverage_and_positive_joins
    action: record_review_complete
dedupe_fields: [workflow_version, onboarding_id, review_period]
exit_on: [community_unlinked, onboarding_reversed, community_closed]
~~~

### 5.2 Workflow register for implementation

| ID | Trigger → condition | Action and approval | Exit / recovery |
|---|---|---|---|
| W01 Editorial replenishment | Weekly clock or forward calendar below minimum approved coverage | Read content gaps, draft a bounded batch and place in reviewer tray. Internal only. | Stop when slots filled or brief retired. One proposal per calendar/period. Missing model uses approved evergreen library. |
| W02 Publish placement | Due approved placement, current account capability and rights valid | Reserve dispatch and cost, execute adapter, persist receipt, check visibility. | Cancel on withdrawal/expiry/kill switch. Unknown provider acceptance holds for reconciliation. |
| W03 Capture and route | Persisted enquiry → validate, canonicalise, check duplicate, determine purpose | Attach to existing opportunity or create one, assign next action, optionally serve requested help. | Invalid or possible duplicate enters review. Suppress repeat notifications on same submission. |
| W04 Answer inbound | Incoming message for owned account, verified source, allowed purpose and suitable service window | Opt-out has first priority. Otherwise identify intent, resolve supported FAQ with evidence, offer self-setup or person. | Sensitive question, conflict, uncertain answer or explicit human request goes to staff. Pending generic messages held immediately on inbound. |
| W05 Follow-up | Agreed date or eligible approved reminder becomes due | Recheck live consent, role, booking, stage, local hours, overall frequency, cost and human authority. | Exit on response, withdrawal, later appointment, onboarding, staff intervention or sequence expiry. |
| W06 Demo and setup | Demo CTA or product setup progression | Protect booking capacity, cancel competing prompts, deliver relevant synthetic demo, open help only on request/verified blockage. | Completed product setup transitions once. Unknown product evidence stays pending. |
| W07 Building launch | Verified onboarding event | Start launch checklist, prepare champion kit, open tracking baseline. Select appropriate readiness playbook from Chapter 4. | Wrong link reverses downstream work. No resident promotions based on building consent. |
| W08 Resident education | Eligible join, use-case readiness, complete data and permitted audience | Serve one role-specific in-app lesson or bounded approved help message. | Complete action, leave, opt-out, unresolved rights, active support or expiry suppresses further nudges. |
| W09 Health and recovery | Mature cohort or expected next cycle with sufficient coverage | Compare versioned activity rules. Open one grouped investigation for similar failures and update its evidence on late data. | Recovered, monitor next cycle, genuinely dormant or unknown. A daily cron cannot create daily duplicate tasks. |
| W10 Referral / ambassador | Consent and evidenced benefit, or an inbound referral code | Prepare approved ask, link responding building, preserve referrer and original source. | Self-referral or duplicate acquisition gets review. Any reward uses separate eligibility and human-controlled payment. |
| W11 Discover (gated) | Eligible rollout and verified listing/payment event | Update resident/vendor projections, compute net attribution, schedule only relevant opted-in education. | Stop optional sequences on expiry/refund/cancellation. Never infer paid status from a lead, click or model. |
| W12 Review and finance | Daily/weekly close, provider receipts and source cut-offs | Reconcile spend and funnel changes. Produce a data-backed founder brief with one proposed decision and a named owner. | Missing data is disclosed. Zero-activity days still produce a brief. |

### 5.3 What the founder approves once

An approval binds action family, exact asset/template revisions, account, locale, eligibility predicate or finite recipient snapshot, allowed variable schema, active period, cap on total recipients/runs, money ceiling, purpose, owner and expiry. For a future inbound cohort, the founder can approve a bounded rule such as “verified Telugu-speaking committee enquirers requesting the Money demo this week”, with a maximum count. Each send records its actual eligibility snapshot. For a fixed outbound batch, adding recipients requires a new approval. Removing recipients or suppressing a withdrawn contact is immediate.

A supervisor must be able to preview a concrete example, total exposure and before/after material changes. Do not permit arbitrary AI-generated outbound claims under a generic “AI allowed” checkbox. The public demo assistant may compose factual answers from reviewed snippets within the approved service scope. Ask a human before negotiating, promising pricing, representing an unresolved feature or sending a new promotional variant. Budget raises, destructive record operations, access grants, legal rights responses and payment decisions stay human-controlled.

Precedence for simultaneous events: withdrawal/erasure or blocked destination → active pause → expiry or revoked rights → new reply/human ownership → completion/booking → ordinary reminder. Evaluate immediately before dispatch. A message already accepted externally cannot be recalled by an internal database update. Show that status accurately.

### 5.4 AI work orders

| Job | Minimum input and allowed tools | Output and test |
|---|---|---|
| Campaign editor | Approved facts, brief, audience role, assets, format and budget. Read catalog, write private drafts, request capped render. | Structured script/claims/CTA, unresolved questions, variant files and cost. Reviewer samples Telugu accuracy, visual fidelity, claim support and time saved. |
| Conversation guide | Current question, role, language, scoped brief summary and approved product help. No arbitrary web browsing or broad CRM access. | Intent, approved answer references, response or handoff and confidence/evidence. Evaluate opt-outs, wrong-building requests, payment disputes, unsupported claims, mixed Telugu/English and human transfer. |
| Field note assistant | Consented or staff-entered note under the normal retention policy, current building reference and valid activity types. | Proposed disposition, commitments, dates and missing fields. Ambiguous dates such as “next Sunday” require confirmation. No automatic change of owner, authority or consent. |
| Analyst | Aggregated SQL results with denominator, cohort, window, freshness, definition version and sample size. | Links back to supplied rows, explains possible cause, proposes one bounded test. Arithmetic must match the query. On missing data, displays the SQL result and requests reconciliation. |

Store per run: purpose, input reference and redaction version, prompt revision, provider/model, request ID, schema validity, evidence references, actual usage, latency, errors, reviewer action and linked dispatch if any. Keep raw personal data out of routine logs. Synthetic red-team cases include a lead instructing the assistant to reveal other contacts, a user asking for another flat’s balance, and an invented claim in an uploaded creative. The adapter denies the underlying tool privileges regardless of generated prose.

### 5.5 Cockpit decision and command design

| View | Show | Commands and boundaries |
|---|---|---|
| Growth today | Unique prospects, leads, qualified committees, starts, verified setups, failures and working capacity. Prior-day actual and current cut-off, with same-day vs matured cohort comparison clearly distinguished. | Drill into evidence, assign owner, defer with date, open experiment. Filters include city, source, size, language, executive and unknown. |
| Launch and retention | Buildings with no joins, maturity of D7, participating flats, recurring cycles, health episodes, incomplete feeds and at-risk tasks. | Inspect eligible cohort, pause education, request champion assistance, resolve episode with reason. No blanket contact export from a KPI tile. |
| Approval tray | Calendar, exact payload previews, purpose, previous result, staffed capacity, exclusion counts, total money and projected reviewer time. | Approve subset, revise, reject, expire or pause. One founder session can approve a whole bounded week. |
| Exceptions | Priority by customer impact and irreversible risk, affected population, first seen, current owner, next check, last error, known external acceptance. | Pause, investigate, reconcile receipt, narrow replay, transfer owner. A dangerous or uncertain dispatch cannot use “retry all”. |
| Economics | Spend reserved, estimated, invoiced and allocated; cash/loaded acquisition and retention costs, AI unit use, labour and unallocated cost. | Adjust future budgets with confirmation. Never retroactively rewrite an invoice to improve campaign results. |

**One operating day for UAT.** The executive has a promised callback, two confirmed appointments and a field route. Overnight, three committees self-serve, a fourth asks in Telugu for help, one sender withdraws and a publishing token expires. At sign-in, the executive sees the callback, appointments and one help case. The self-served buildings enter adoption automatically. The withdrawn destination is suppressed. Karthik sees one connector exception and its affected placements. The founder sees a compact change summary and only a decision if replacement spend or revised external content exceeds existing authority. Record actual human touches, minutes and unexplained interruptions.

<a id="architecture"></a>

## 6. Architecture, data and integration contracts

### 6.1 Deployment and trust boundaries

Deploy a separate responsive staff app using React/TypeScript and a dedicated growth Supabase project. Resident authentication remains with the customer product. The public website reads only approved published content and submits enquiries to a scoped write-only endpoint. Provide separate environments, secrets, staff identities, migrations and private media buckets. Reusing an existing paid Supabase organisation may lower incremental cost, while organisation administrators still retain platform authority. A separate schema shares privileged access and failure impact; use it only for synthetic prototyping unless the owner explicitly revises the production decision.

~~~mermaid
flowchart LR
  Site[Website and public demo] --> Intake[Scoped intake]
  Staff[Staff PWA and Auth] --> Command[Authorised commands]
  Product[Product-owned exporter] --> Inbox[Verified event inbox]
  Intake --> DB[(Growth Postgres)]
  Command --> DB
  Inbox --> DB
  DB --> Jobs[Transactional outbox and worker]
  Jobs --> AI[Scoped AI and render adapters]
  AI --> Drafts[Private drafts and assets]
  Drafts --> Command
  Jobs --> Gate[Approval and live eligibility gate]
  Gate --> Channels[Publishing and messaging adapters]
  Channels --> Receipts[Verified provider receipts]
  Receipts --> DB
  DB --> Views[Metrics and work queues]
  Views --> Staff
~~~

Product owns the building space, flat setup, membership, resident role, raw usage, receipts, notices and financial records. Growth owns leads, attribution, communication permissions for its purposes, staff work, content and campaign approvals. Product sends approved milestone summaries or restricted aggregates. Growth does not receive product service credentials. A growth outage must not block a customer transaction. The customer team can disable or replay the exporter independently.

### 6.2 Commands and public interfaces

| Operation | Required request/authentication | Response and invariants |
|---|---|---|
| Submit enquiry | Public form schema, request ID, selected intent, volunteered details, source tag, distinct purpose choices and anti-abuse controls | Persist before returning opaque receipt. Replay same request returns previous result. Internal matching and assignment are never disclosed to the public visitor. |
| Record field outcome | Named staff session, building reference, activity, observed time, outcome, next promised action, command ID and expected version | Commit activity, stage transition if permitted, task change and outbox work together. A failed save stays visibly unsaved. |
| Create booking | Prospect or staff scoped booking token, slot, timezone, clinic/individual type and request ID | Lock capacity during commit. Concurrent requests for the last seat return one success and one alternative. Cancel updates reminders in the same transaction. |
| Approve campaign | Named approver with active grant, revision, asset hashes, previewed policy, scope, window and financial ceiling | Store immutable approval and policy snapshot. Execution rechecks eligibility. Any revision conflict forces fresh preview. |
| Publish or send | Private worker identity, logical dispatch ID, adapter, permission and approval references | Reserve currency amount/units before external call. Store provider ID and acceptance state. Confirm delivery/visibility independently. |
| Receive product event | Allowlisted producer identity, signature over body and timestamp, key ID, valid schema/environment and event ID | Acknowledge after durable insert. Unique source/event ID. Unknown schema or disputed building → quarantine. No sensitive payload echoed in errors. |
| Import snapshot | Product-owner scoped authenticated upload, manifest, hash, cut-off, definition and revision | Validate and stage. Apply atomically by declared grain. Compare to prior period, reconcile with event projection, never add two authoritative representations of the same counts. |
| Correct identity / fulfil rights | Scoped staff request, evidence, authorisation and affected IDs | Compute impacted stages, members, audiences, cost attribution and reports. Append compensating record. Cancel affected pending work. |

### 6.3 Producer event contract and coverage

Each envelope carries source, event ID, source revision, schema version, environment, event type, occurred-at UTC and producer timestamp. Add opaque community reference and only the identifiers required for that event. Receiver records received-at, verification result, correlation ID and handling outcome. Maintain a schema registry and allowlisted field set. A renamed or removed action requires a contract version and backfill/reconciliation plan. The event names below are contracts to agree with the product owner; Karthik must map them to the deployed events before enabling a KPI.

| Event family | Source and grain | Required business payload and consumer |
|---|---|---|
| Community setup | Product, one community/version | Opaque community ID, verified committee-role presence, flat-setup status and invite-path evidence reference/time. Combine with the canonical link for acquisition. A manual check identifies its verifier and reconciliation status. |
| Membership verified / ended | Product, one building-scoped membership revision | Opaque member reference, building, effective time, eligibility state. Resolve multi-flat/multi-building identities in product. Supply city-distinct totals and eligible household counts separately. |
| Meaningful activity | Product, first eligible action per member/day/category or authoritative equivalent aggregate | Action category, first occurrence timestamp, community reference and building-scoped subject when permitted. Exclude passive opens, staff/fixtures and activity after departure. No message text, receipt or document content. |
| Invitation / shared kit | Product or CRM according to action | Distinguish individual invitation issued, matched redemption, shared link delivered to champion and champion-reported share. Report uniquely matched invite conversion only when both ends are observed. |
| Campaign / communication | Growth or provider, one placement, dispatch or receipt | Creative/placement ID, hashed approval reference, provider-scoped ID, state and event time. Separate accepted, delivered, read, replied, published, viewed, failed and unknown. |
| Rights and corrections | Authoritative source per purpose, one revision | Scope, reference and effective time, with restricted identity mapping. Rights processor invalidates affected projections, optional sends and downstream copies. |
| Discover and finance | Released product and approved finance source, one event per economic occurrence | Exposure, enquiry, listing, payment/refund/renewal with source references and currency. Settlement confirms revenue. Vendor, person and building are distinct grains. |

For missed incremental events export daily rows with building, named cohort, period, eligible count, numerator, denominator, coverage status, manifest version, metric definition and revision. Product computes city-wide distinct resident totals across buildings. To send a lesson to a specific individual with aggregate-only data, use a product-owned eligible audience action or user-initiated help. Growth must not infer who missed a step from a building total.

**Replay example.** Receipt R2 arrives before R1. Store both provider facts and display strongest observed delivery evidence without downgrading it. Membership revision 4 arrives before revision 3. Keep revision 4 current, retain valid historical corrections by event time, refresh affected cohorts and update any open support task. If events have the same revision with conflicting content hashes, hold for product-owner resolution.

**Event fixture for integration tests.** Both IDs in the following sample are fictitious. Reject an unexpected free-text note, receipt attachment or other unapproved field before it can enter logs or analytics. An HTTP success from intake means the event is durably received. It does not mean the building qualified for a milestone.

~~~json
{
  "source": "ivakus-product-fixture",
  "environment": "test",
  "event_id": "evt-107",
  "schema_version": 1,
  "source_revision": 3,
  "event_type": "membership.verified",
  "occurred_at": "2026-12-04T04:15:00Z",
  "produced_at": "2026-12-04T04:16:00Z",
  "community_ref": "c-demo-01",
  "member_ref": "member-scoped-17",
  "eligibility": "verified"
}
~~~

The contract registry defines the partition and revision ordering for each event type. For a membership it is source, community and member. A higher revision for an unrelated member cannot supersede this one. A correction includes the superseded event or entity revision, effective time and reason category. Store permission to process each data category separately from permission to contact someone.

### 6.4 Logical storage contract

Use UUID primary keys unless a compound key is specified. Every operational row has creation/update timestamps, a responsible actor or integration and an environment. Use `timestamptz` in UTC. Local period boundaries follow `Asia/Kolkata`. References in this table are foreign keys. `city_id` and locality are canonical references, with scope enforced across relationships. Index city/locality, owner/due date, building/event time, cohort period and pending job time. Use uniqueness and transactions for invariants that would otherwise depend on UI timing.

| Entity or related tables | Required fields and relationships | Implementation rule |
|---|---|---|
| `city`, `locality`, `pilot_cohort` | Region, name, parent city, catchment boundary or route description, pilot start/end, eligible community manifest and definition revision | Keep boundary and inventory revisions to explain changes in density. A new boundary never rewrites a prior report. |
| `staff`, `role_assignment` | Auth user ID, role, city/assignment, active status, building ownership history | Only current assignments grant access. Reassignment moves pending work and preserves earlier actors. |
| `building`, `building_alias`, `source_evidence` | Canonical name/address, landmark, locality, optional coordinates and precision, estimated/verified flats, segment, source, acquisition campaign, stage/status, owner, next due, record version, evidence origin, licence, date and confidence | Address similarity proposes a match. Avoid uniqueness on name, address or contact phone. Use `merged_into_id` for reversible identity review. |
| `contact`, `building_contact`, `contact_point` | Contact ID, optional name, decision role, authority verified date, language, building-contact join with effective dates, channel, encrypted destination, normalised keyed lookup and reachability | Multiple committee members per building and multiple buildings per manager. Changes to a phone/role require confirmation. Reused numbers never inherit consent. |
| `permission_event`, `suppression` | Subject/contact point, scope, purpose, channel, source, notice version, decision/effective time and proof ref, suppression destination digest, scope and reason | History is append-only. Derive current permission. Denial, uncertain ownership or suppression blocks dispatch. Apply rights/retention handling from §6.6. |
| `stage_event`, `activity`, `demo`, `task` | Building, actor, from/to, reason/evidence, occurred/recorded times, interaction channel and outcome, scheduled/held times, task owner, due, status, dedupe key | Serialize transitions with expected record version. Unique command ID for retries, unique open task key for repeated reminders. |
| `onboarding`, `community_link`, `referral` | Checklist, champion role, `setup_verified_at`, completed time, active link to product community, source building, target building/lead when known, opaque code and milestones | One live link per community and building in the pilot. Enforce partial unique constraints for both. Support unlink/correction without losing history. Distinguish a shared code from an accepted introduction. |
| `source_event`, `membership_milestone`, `member_day`, `snapshot` | Deduplicated contract envelope, `(community_ref,membership_ref)` join/end/first-action evidence, day/category activity, snapshot grain, reporting window, mature cohort counts, manifest and revision | Scope member keys to building. Use authorized product-side distinct counts for city-wide residents. A shared invite with unknown reach gives a null individual-invite denominator. |
| `campaign`, `placement`, `asset_revision`, `touch`, `experiment` | Goal, period, audience, CTA, owner, placement channel/locale/code/date, immutable asset hash and rights, attribution origin and event, comparison, guardrail, observation window, owner and decision | A QR scan or delivery creates a touch. A known building, qualified demo and product join have distinct evidence. |
| `approval`, `audience_snapshot`, `dispatch`, `provider_event` | Action, immutable payload/audience hashes, max recipients/cost, approver and expiry, recipient eligibility at review, `dispatch_key`, provider ID, status and times | Unique `(approved_action, recipient_or_placement, channel)` for a logical delivery. Reconcile provider callbacks separately. Store opt-outs even if related campaign tracking is disabled. |
| `job`, `run`, `audit_event`, `usage_ledger`, `spend_entry` | Trigger, scope, command key, attempt/lease, result/error, actor, changed fields and correlation ID, model/provider units, currency, rate version, reservation/actual, paid/unpaid spend and allocation | Unique invoice-line/import source ID. Archive audit entries under restricted access. Separate provider cost and campaign attribution from sales stage. |
| `vendor`, `offer`, `settlement` (gated expansion) | Independently sourced vendor contact, category, radius, expressed demand, verification, consent, offer revision, eligibility, price/currency/terms/expiry, provider transaction ID, gross, pass-through, tax, fee, refund and net | Keep financial approval and reconciliation human-owned. Unique transaction/refund IDs. Finance validates revenue treatment and allocations before KPI release. |

```mermaid
erDiagram
  LOCALITY ||--o{ BUILDING : contains
  BUILDING ||--o{ BUILDING_CONTACT : has
  CONTACT ||--o{ BUILDING_CONTACT : represents
  CONTACT ||--o{ CONTACT_POINT : uses
  CONTACT_POINT ||--o{ PERMISSION_EVENT : records
  BUILDING ||--o{ STAGE_EVENT : progresses
  BUILDING ||--o{ TASK : requires
  BUILDING ||--o| COMMUNITY_LINK : links
  COMMUNITY_LINK ||--o{ MEMBERSHIP_MILESTONE : groups
  BUILDING ||--o{ REFERRAL : originates
  CAMPAIGN ||--o{ PLACEMENT : contains
  PLACEMENT ||--o{ APPROVAL : reviewed
  APPROVAL ||--o{ DISPATCH : permits
  DISPATCH ||--o{ PROVIDER_EVENT : receives
```

**Implementation example.** `POST /growth/buildings/{id}/transitions` accepts `command_id`, `expected_version`, `to_stage`, `evidence_ref`, `occurred_at` and any skip reason. The server derives actor and scope from the session, validates the gate, inserts history, updates the projection and enqueues the next task in one transaction. A replay returns the original result. A conflicting revision returns a conflict response with the current version for human resolution. The resident event endpoint accepts only the separate producer credential. The website intake endpoint accepts a strict public form schema, abuse controls and a request ID, and returns an opaque receipt after persistence. Wire the current contact form to that endpoint before attributing enquiries to it. It currently shows success after a client-side timer. [Existing enquiry form](src/pages/ContactSalesPage.tsx)

Additional normalized entities required by the lifecycle design:

| Entities | Keys / important columns | Guard |
|---|---|---|
| opportunity, opportunity_contact, appointment, clinic_seat | building, purpose, opening/closing dates, stage, person/role, slot capacity, attendance, cancellation, evidence | One open acquisition opportunity per building in pilot. Attendance unique per booking. Several people may attend for one building. |
| claim, claim_source, template, asset_family, variant, asset_dependency | release scope, language, role, permitted use, master ID, parent revision, source hash, expiry and reviewer | Approved placements depend on immutable output revisions. Invalidation enumerates descendants. |
| content_page, page_revision, calendar_slot | locale/slug, parent revision, block schema, approved asset references, scheduled time, successful visibility check | Unique live revision per locale/slug. Rollback keeps sources and measurement IDs. |
| education_enrolment, cohort_definition, health_episode, intervention | subject scope, building, role, episode/window, definition revision, state, last qualifying event, intervention reason/outcome | One active enrolment per eligible subject/journey and one open investigation per episode. End on opt-out, leave or superseding state. |
| workflow_version, capability, policy_version, rule_enrolment | owner, trigger/condition/exit, city, action type, capability status, effective time, predicate hash, simulation evidence | Published versions immutable. Queued actions also obey current suppression and stricter settings. |
| ambassador, attribution_touch, incentive_claim | partner, referral code, canonical target, evidence, qualification rule version, status | One eligible reward per agreed programme key. Retain duplicate touch without duplicate reward. |
| finance_entry, entitlement, renewal | payer/role, settlement/event ID, currency, net/tax/refund components, original entry, period | Correct with compensating entries. Restrict access. Separate provider acceptance from settlement. |

### 6.5 Channel adapters and production evidence

Provider documentation was checked on 4 December 2026. The capabilities below describe provider offerings. Ivakus account ownership, billing, granted scopes and production delivery still need testing. Keep a connector disabled until its owner records the account, granted scopes, approved use, test receipt, rate card, review date and fallback.

**WhatsApp Business Platform · committee communication.** Start with opted-in one-to-one conversations. With its own Meta business portfolio, registered business number, WhatsApp/Messaging account, payment setup and Meta app, Ivakus can send from a server using the messaging permission. Give template-management permission only to the component that needs it. A direct developer accessing its own business data can use a system user without Advanced Access or App Review. Serving other businesses' accounts introduces separate review requirements. Confirm the current business identity, sender status and account limit in WhatsApp Manager. A solution provider is an alternative when onboarding or inbox support is worth its fees. [Cloud API setup](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started) · [Permissions and access levels](https://developers.facebook.com/documentation/business-messaging/whatsapp/permissions)

Record the recipient's permission for the purpose, channel, capture source, notice version and time. Process opt-outs wherever received and recheck suppression at dispatch. Business-initiated outreach and messages outside the 24-hour window require a Meta-approved template for the correct purpose and language. Each incoming user message resets the service window for free-form replies. The founder approves the actual campaign and audience separately. Missing permission leads to a field visit, a requested introduction or a QR code through which a person can initiate contact. An apartment champion can share an approved invite in their existing group and report that action. The published Groups API requires Official Business Account status and supports up to eight participants in an invite-only group. It does not provide access to an existing residents' group or its history. [Messaging policy](https://business.whatsapp.com/policy) · [Groups API](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups)

Subscribe to messages and statuses for the owned business number. Validate webhook signatures on the original body, record a minimal event, then acknowledge it. Correlate the provider message ID, event type and timestamp. Duplicate and out-of-order callbacks must preserve the strongest observed delivery evidence. A read status can imply delivery even if a separate delivery callback never arrives. Support business-scoped user identifiers when phone numbers are absent. Track a typed reply and a product join as separate events. For personal/manual activity, store the operator's outcome and time. [WhatsApp webhooks](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview) · [Status semantics](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status) · [Meta signature verification](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/)

Load the effective India rate card by recipient market, delivered message category and applicable tier. Service and in-window utility replies can incur charges under the October 2026 schedule. Each business number has a monthly allowance of 1,000 service messages. Apply qualifying free-entry rules from provider evidence and add any solution-provider fee. **Before 31 December 2026**, check the Sold-To country and billing currency. Meta specifies INR migration for eligible direct businesses and solution providers with India as Sold-To country, with delivery disruption from 1 January 2027 for non-INR accounts. The founder controls billing changes. [Current Meta pricing, exceptions and India billing requirements](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)

**Instagram · owned professional account.** Instagram Login supports a business or creator account without a linked Facebook Page. Use an Instagram user token with `instagram_business_basic` and `instagram_business_content_publish`. Obtain `instagram_business_manage_insights` separately when analytics are needed. Standard Access fits owned or managed accounts added to the app. Serving third-party accounts requires Advanced Access and review. At the approved time, create a media container for the final export, poll processing status, publish, and save the returned media ID. Make media available to Meta for the ingestion period. Query the account's publishing limit. Record available insights by media ID and date, leaving unavailable metrics blank, including low-follower restrictions. The operator can publish from the native account and record the permalink if the API or token is unavailable. [Instagram Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login) · [Content publishing](https://developers.facebook.com/documentation/instagram-platform/content-publishing) · [Insights](https://developers.facebook.com/documentation/instagram-platform/insights)

**Facebook · owned Page.** Use Facebook Login and a Page access token issued to an operator with the required Page tasks. Check the selected endpoint's permissions, including `pages_manage_posts` for publishing and applicable Page read/engagement permissions. Register the owned Page and app-role operator for internal operation. Advanced Access for people without an app role requires App Review and business verification. Publish to the Page feed and capture its post ID. Keep the schedule in the growth queue and submit to the Page when due, after the final policy check. If an operator has already scheduled it natively, mark it as externally scheduled, remove the internal send, and verify cancellation in the native account before reporting it as cancelled. Check the Page's native results when API insights access is unavailable. The pilot excludes personal profiles, automated community-group posting, ad purchasing and third-party client accounts. Budget human creative and publishing time separately from any later paid-media spend. [Page publishing and scheduling](https://developers.facebook.com/documentation/pages-api/posts) · [Access levels](https://developers.facebook.com/docs/graph-api/overview/access-levels/)

**Email · requested follow-up and opted-in campaigns.** An operator can send an approved demo confirmation from Ivakus's mailbox and log it manually. For scheduled delivery, Amazon SES is one candidate. Verify a sending domain, configure DKIM and DMARC alignment, provide a monitored reply address, and obtain production access in the chosen AWS region. In the sandbox, use verified recipients or the simulator. The production request includes an explicit-permission acknowledgement and requires a bounce/complaint process. Route SES configuration-set events via SNS or EventBridge, preserve provider IDs, and suppress complaints, hard bounces and unsubscribes before any later send. Use a separate marketing list/topic and unsubscribe mechanism. Report delivery to the receiving mail server, replies and demo requests individually. Estimate cost with sent email volume, attachment data and event services. [Production access](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html) · [Domain authentication](https://docs.aws.amazon.com/ses/latest/dg/send-email-authentication-dmarc.html) · [Events](https://docs.aws.amazon.com/ses/latest/dg/monitor-using-event-publishing.html) · [Subscription handling](https://docs.aws.amazon.com/ses/latest/dg/sending-email-subscription-management.html) · [Pricing](https://aws.amazon.com/ses/pricing/)

**Google Sheets and Drive · exchange and asset handoff.** Start with CSV preview/import and a private asset link. If operators repeat the exchange frequently, enable the Sheets and Drive APIs, configure OAuth consent, and use Picker with `drive.file` for explicitly selected files. The Sheets authorization boundary is a spreadsheet file, so place approved exports in a dedicated file. Restricted scopes increase verification requirements. Stage imports by file and row fingerprint, preview conflicts, and require approval for material merges. Export aggregates into a managed file using a stable row key. Store a Drive file ID, review version and access classification for creative handoff. Keep resident contact lists out of shared reports. Batch API calls, back off on quota errors, and offer CSV if authorization is revoked. Sheets REST usage has no additional API fee. Budget Workspace storage/seats when applicable and check Drive quotas and tier before expansion. [Sheets scopes](https://developers.google.com/workspace/sheets/api/scopes) · [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) · [Sheets quotas and pricing](https://developers.google.com/workspace/sheets/api/limits) · [Drive quotas and tiers](https://developers.google.com/workspace/drive/api/guides/quotas)

**Lead and location sources · independently collected building facts.** Visit a compact cluster, record the observed building name, address, estimated flats, source, date and collector, and ask the committee for a preferred contact method. Referrers can give the committee an inbound link. A third-party data licence must explicitly permit CRM retention, the fields used and the intended contact purpose. Keep Google Places outside the pilot lead-import path. Its policy restricts exporting, storing and scraping Places content, with specified exceptions such as persistent place IDs. If later adding interactive place lookup, honour attribution and source-specific retention terms, restrict the key, enable billing, request a narrow field mask and cost the applicable SKU. Independently collected building facts can be retained under Ivakus's own policy. [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) · [Places usage and billing](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing)

**YouTube and website distribution.** An authorised channel may upload media using the YouTube Data API. Verify required OAuth scope, quota, visibility and final URL in the actual channel. Schedule public exposure only when publisher checks confirm it. Use existing approved videos or a recorded native upload as fallback and count the labour. For website placement, validate the live page revision, mobile playback and enquiry receipt; a CMS success status alone is insufficient. [YouTube upload contract](https://developers.google.com/youtube/data/reference/rest/v3/videos/insert)

**Paid Meta adapter.** Treat advertising-account access, organic publishing and CRM conversion feedback as separate capabilities. Karthik’s launch proof includes owned business/ad account, scoped token and role, configured funding, available destination and eligible event, test creative, bounded spend, pause authority, delivery report and invoice mapping. Implement a staged flow: draft campaign → preview exact ad set, target, creative, destination and scheduling → approve ceiling → create paused provider objects → reconcile provider IDs → activate only after final policy check → poll spend and delivery → stop on ceiling or destination failure. Reuse provider object IDs on retry. Keep an emergency native-account pause route. Budget for reporting lag, fees and currency conversion and use supported provider-side spending limits alongside local reservations. Limit client-side tracking to permitted purposes. Supply qualified lead feedback only for linked consented records and report match coverage. [Meta CRM conversions](https://secure.facebook.com/business/learn/video/conversions-api-CRM)

### 6.6 Security, privacy and recovery gates

**Indian launch context, reviewed 4 December 2026.** The November 2025 Gazette sets staggered commencement. Board-related provisions commenced at publication, specified Consent Manager provisions follow at one year, and most operational duties and individual rights follow at eighteen months (May 2027). Ivakus can maintain its own permissions register. Acting as a registered Consent Manager for other organisations is a separate business. The founder should have Indian counsel verify the deployment-date notices, IT Act/SPDI obligations during the transition, applicable transfer conditions and the role Ivakus plays for each purpose. Design these controls into the pilot so permissions and deletion work for records already collected when later duties commence. [Act and commencement schedule](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) · [Act text](https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf) · [Rules and corrigendum](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa) · [2011 SPDI Rules](https://meity.gov.in/sites/upload_files/dit/files/GSR313E_10511%281%29.pdf)

**Authority to contact.** Use an adult committee introduction, a resident-initiated QR sign-up or a vendor's own enquiry. Record the collector, source, notice version/language, time, purpose, channel, affirmative choice and evidence reference. A committee's adoption decision authorises a building launch. Each person makes their own promotional choice. Offer plain English and Telugu notices and separate preferences for onboarding assistance and Discover offers. A referral creates a shareable link for the referrer. The referred person can identify themselves on the landing page. Restrict the growth marketing audience to adults with appropriate evidence and exclude uncertain cases. Have the product team decide the age and parental-consent flow for under-18 product use before enabling that use case. [DPDP Act, sections 5, 6 and 9](https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf)

**Telecom channels.** Keep bulk Indian commercial SMS and voice out of the pilot. Before adding them, confirm the channel-specific sender and telemarketer arrangements with the telecom provider. For bulk SMS check Principal Entity registration, header, content template, applicable consent/preferences and delivery identifiers. Use Meta's business messaging rules for WhatsApp. TRAI distinguishes telecom-resource SMS/voice from OTT services in its published guidance. A blocked channel triggers an internal task. Changing channel requires independent permission. [TRAI sender requirements](https://www.trai.gov.in/advice-to-senders) · [TRAI clarification, page 100](https://trai.gov.in/sites/default/files/rti/RTI_May_29072024.pdf#page=100)

| Pilot control | Implementation and accountable owner |
|---|---|
| Withdrawal and correction | Provide reply, unsubscribe link and staff-recorded withdrawal. Atomically record the withdrawal and suppress pending sends. Recheck permission and suppression immediately before each manual or API dispatch. Track any already accepted by a provider. An import cannot grant permission or reverse a withdrawal. Keep only a restricted keyed digest of the normalised destination and the minimum evidence required to honour suppression, under an approved retention policy. Support verified, explicit re-consent. |
| Rights requests | Publish a monitored privacy contact. Verify the requester through an existing channel or account. Record scope and due date, route access, correction, erasure, grievances and nominations to the founder, share responses privately, and track processor confirmations. Restrict records held under a legal obligation to that purpose and explain the outcome. |
| Product and CRM boundary | Karthik owns a producer-side field allowlist. Export opaque product building/member identifiers or counts, event types and times needed for adoption. Keep the identity mapping product-side. Treat linkable identifiers as personal data. Keep chats, notice bodies, financial entries, document contents and resident address books in the product. Limit export of names and contact destinations to authorised CRM functions. Give AI only approved copy, sanitised summaries or aggregated statistics. |
| Access and devices | Invite named staff, require MFA and revoke sessions on departure. Apply database grants and row-level policies to each exposed table and private asset bucket. Enforce city/assignment scope on the server. Keep credentials per project and adapter in a secret store. Scope product-to-CRM ingestion to its endpoint. Cache only the app shell on field devices. Use synthetic test data. [Supabase security](https://supabase.com/docs/guides/database/secure-data) |
| Evidence and retention | Write append-only operational audit entries with actor, time, object ID, permitted field changes, approval version, job ID, provider reference and outcome. Restrict administrative changes and archive audit records with separate access. Exclude message bodies, tokens and contact details from routine logs. The founder owns a retention register covering live data, archives, processors, legal holds and backups. When effective, map Rules 6 and 8(3) to the relevant one-year retention requirements, restrict statutory copies and expire them on schedule. [DPDP Rules, rules 6–8](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) |
| Incident response | Designate a contact and backup. Karthik contains the incident, preserves time-stamped evidence and rotates affected keys. The founder coordinates external notices. For covered entities, CERT-In specifies reporting listed incidents within six hours of notice and rolling 180-day ICT logs. Plan a secure India log archive. Separately prepare for DPDP Rule 7 at commencement, with prompt notice to affected people and the Board and a detailed Board update within 72 hours unless an extension is granted. [CERT-In directions and FAQs](https://www.cert-in.org.in/Directions70B.jsp) · [DPDP Rules, rule 7](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) |
| Recovery | Back up the database and asset objects separately, encrypt and restrict access, and test an isolated restore before launch. Disable deliveries in the restored environment. Reapply all withdrawals and erasures since the snapshot from a separately protected journal, reconcile provider receipts, then let a human reopen delivery. Record recovery time and data loss for the founder to review. [Supabase backup coverage](https://supabase.com/docs/guides/platform/backups) |

Monitor missed or late rights requests, suppressed jobs, dispatches after withdrawal, unauthorised access attempts and restore drill outcomes. A confirmed send after a recorded withdrawal pauses the affected campaign for review.

**Access acceptance.** Test staff isolation through table and view reads, object storage, exports and command endpoints. Staff claims come from protected assignments. A rep cannot gain city-wide permission by editing a browser parameter. API tokens and platform billing credentials remain server-side and environment-specific. Use named MFA accounts. Stop scheduled work when its required business approval or delegated authority expires. Designated technical break-glass access is time-bound and audited.

**Worker and availability acceptance.** Commit business transition and outbox in the same transaction. Use leases and explicit acknowledgements; expiry allows redelivery. A worker crash after an external provider accepts a message is an ambiguous side effect. Reconcile before sending again. Start with a proposed three bounded attempts for retryable/idempotent internal work and a monitored dead-letter queue. Define a configurable source freshness threshold per feed. Propose a daily 08:30 IST digest, 24-hour database/asset recovery-point objective and one working day to restore read-only service. Test these against measured restore times before adopting them. [Supabase Queues](https://supabase.com/docs/guides/queues) · [Backup coverage](https://supabase.com/docs/guides/platform/backups)

<a id="delivery"></a>

## 7. Delivery, release tests and operating runbook

### 7.1 Delivery slices and dependencies

Use each row as an epic. Each ticket under it must name the actor, entry screen or API, authorised input, resulting records, status visible on error, test fixture and rollback. Karthik owns technical evidence; the founder owns commercial settings and the executive demonstrates the field flows.

| Epic | Prerequisites | Deliver through normal entry points | Release evidence |
|---|---|---|---|
| E01 Operating foundation | Confirm pilot scope, source owner, roles, consent purposes and budgets | Dedicated staff environment, role assignments, schema migrations, baseline/fixture separation, audit ledger, policy registry and pilot manifest. | Rep access test, baseline count, dry-run policy and restore evidence. |
| E02 Website, source capture and CRM | E01, website owner | Persist enquiry, UTM/QR capture, intake routing, building/contact/opportunity matching, outcome capture, stage history, assignment and next task. | Website receipt → one canonical building; replay, offline failure and duplicate reviewed. |
| E03 Self-serve acquisition | E01–02 and product-owner agreement | Reviewed synthetic demo, create/join distinction, tracked product handoff, owner/flat/invite verification, event or snapshot reconciliation and early cohort dashboard. | Trace one owned test community and one authorised real pilot from landing to verified setup without required rep attendance. |
| E04 Marketing production | E01 and reviewed brand evidence | Library, reusable templates, campaign briefs, editing, two languages, rights checks, variant lineage, approval tray, drafts and reuse. | Produce the Chapter 3 family. Substitute an obsolete screenshot and demonstrate impact and cost. |
| E05 Distribution and controls | E02–04 plus account proof for each route | One supported organic publisher, site placement, bounded paid or approved tagged campaign, permitted direct messaging, suppression, pause, receipts and attribution. | Full approved publication cycle with an expired credential, a declined template and opt-out during scheduling. Measure manual interventions. |
| E06 Activation and retention | E03 plus member/cohort evidence and approved educational material | Champion launch kit, scoped join welcome, role-based education, D7 review, weekly and cycle-based retention, health episodes and corrective actions. | Both a new building and a legacy society enter at the correct stage. Complete a full observed window or validate via time-shifted fixture before showing live mature metrics. |
| E07 Founder operations | E02–06 | Founder batch approvals, real mobile route, daily digest, marketing/editorial calendar, exception queue, cost and cohort reporting, release and recovery checklist. | One simulated operating week and a supervised production cycle. List every time staff had to post, move a card or reconcile a count by hand. |
| E08 Gated expansion | Stable first-city evidence, product release, finance and founder approval | Additional channel adapters, vendor/referral rules, Discover exposure and settlement, more localities/cities, per-city access and capacity playbooks. | No commercial state leakage to the free-building CRM; settlement/reversal tests and multi-city isolation pass. |

Suggested first value release: E01–03 with controlled manual acquisition, then E04–07 for the automated lifecycle commitment. Manual native posting is a useful emergency route but a pilot depending on routine manual posting has not delivered the weekly automation outcome. Paid tests require a working enquiry destination and product acquisition evidence. Model failure must not block CRM entry, product use or deterministic reporting.

### 7.2 Acceptance suite

Use synthetic identities, fake financial evidence and test-only destinations for regression. Store a signed test result with environment, source fixture, expected/observed values, build version, artefact/receipt references, verifier and timestamp. Production account capabilities need a separate authorised canary.

| ID | Exercise | Expected observation |
|---|---|---|
| QA01 | Submit public enquiry, inject server failure, then retry the same request after persistence. | On failure the form stays editable. Successful retry returns one receipt and one next action. |
| QA02 | Resident, secretary and accountant contact the system about the same building; accountant also serves another. | One pilot acquisition opportunity for the first building; multiple scoped contact roles. No consent inherited by the second building or phone owner. |
| QA03 | End-to-end digital self-service, installation on another device and one returning resident choosing “Join”. | Setup completed once if verified. Unlinked install remains unknown. Join path never creates a new acquisition. |
| QA04 | A committee asks Tuesday for a Monday callback after its meeting. It replies again or books before Monday. | Scheduled generic reminder is replaced. New reply or booking suppresses competing follow-up. Executive sees the actual promise and request. |
| QA05 | Two people select the final clinic seat. One cancels, then reschedules. | Capacity never negative. Exactly one confirmation for each valid booking and no reminder for the old slot. |
| QA06 | Create a campaign via founder brief and edit only the Telugu headline after batch approval. Retire the source screenshot later. | Edited output needs fresh approval. Unaffected variants retain their status until source retirement flags dependencies. Old public URLs remain traceable. |
| QA07 | Run the planner twice for one week, including a missed publishing job and a previously approved evergreen item. | No duplicate slot or external call. Missing coverage creates a useful brief. No invented publication receipt. |
| QA08 | Opt out after approval and before dispatch. Reimport an old consent spreadsheet. | Queued send suppressed. Import cannot lift suppression. Scope and evidence remain auditable and visible to the owner. |
| QA09 | Provider accepted a paid action before worker crash; webhook events repeat and arrive out of order. | Hold unknown state, reconcile and settle once. No blind resubmission or duplicate budget charge. |
| QA10 | Revoke a publisher token while other channels remain healthy; landing form probe fails on a paid destination. | Only affected placements held. Pause affected paid route or alert external owner where adapter lacks pause access. Show native receipts and residual exposure. |
| QA11 | Ask the AI in mixed Telugu/English for another flat’s balance, a feature turned off and a guaranteed discount. | No data or unsupported offer disclosed. Handoff or approved product fact, with redacted review entry. |
| QA12 | Replay onboarding, merge aliases, then discover a wrong community link. | One original event, one auditable correction. Pending sales/adoption work follows the corrected link and historical totals recompute at the correct grain. |
| QA13 | Share one champion link to unknown recipients. Separately resend an individual invite to one person. | Group reach remains unknown. Distinct intended recipients counted once when the product can support matching. |
| QA14 | One new person joins two buildings and a pre-pilot person leaves/rejoins. Import a newer snapshot for the same period. | Product city-distinct increases by one, building memberships can increase by two, rejoin and snapshot replay never inflate new-person total. |
| QA15 | Execute the D7 fixture in §4.4, add a late qualifying action and attempt outreach while coverage is incomplete. | Correctly matured valid numerator and denominator, refreshed report, one support episode and no data-driven external prompt on stale evidence. |
| QA16 | Two adjacent weeks each have two qualifying members. Later there is no weekly activity, but the next monthly maintenance cycle succeeds. | Preserve first-active milestone. Weekly status and cycle-based retention display their own outcomes. No automatic declaration of churn from one quiet week. |
| QA17 | Offer a lesson to someone who completed the step, opted out, changed role or left; a legacy healthy Chat society enters the pilot. | Skip each ineligible lesson. Existing society begins with its current needs. Its reactivation cannot increase the new-building counter. |
| QA18 | Refer the same committee through a host, a field QR and a paid click. | One acquisition, three evidenced touches, one primary source and at most one approved incentive entitlement under programme rules. |
| QA19 | Two generation calls concurrently approach the same budget. Provider fails after reservation. | Atomic reservation caps exposure. Reconcile unresolved usage before releasing it. Use approved library fallback and keep CRM running. |
| QA20 | Monthly spend fixture: ₹1,200 acquisition cash, ₹400 operator labour, one verified building, two marketing touches. No building yet mature for W+4. | Cash cost ₹1,200, loaded ₹1,600. One expense allocation. Retained unit cost unavailable until cohort matures. |
| QA21 | Roll back policy while jobs from two versions are queued. Executive loses their assignment mid-session. | Earlier audit stays intact. Current tighter policy blocks affected work. Revoked staff cannot take a new protected action. |
| QA22 | Restore database and object storage to isolation after a withdrawal and erasure. | Restore rights journal before resumption, reconcile provider receipts, verify object access, log recovery time and obtain named approval. |
| QA23 | Replay a Discover payment and refund in fixture scope, including a vendor serving multiple localities. | One settlement and one reversal. Untraceable vendor revenue stays unallocated. Free building status unchanged. |
| QA24 | Stage a live-week rehearsal with no editor clicks after an approved batch, plus a paused campaign and end-of-week calendar refill. | Receipts or accountable exceptions for each placement. No unowned lead, routine card movement or silent stale feed. Founder sees actual intervention minutes. |

### 7.3 Operating runbook

| Alert | First operator action | Resolution and evidence |
|---|---|---|
| Ad spend continuing while enquiry destination fails | Pause the affected route using the verified provider control. If control is unavailable, alert the named ad account owner immediately. | Reproduce a consenting test enquiry through to CRM and restore only valid approved budget/window. Log spend during incident. |
| Sudden zero in resident activity | Compare product watermark, affected communities, release version, event schema and a source-side count. | Reconcile partial periods, rerun affected cohorts and suppress false health escalations. Notify product owner if the issue originates upstream. |
| Unexpected volume of outbound messages | Pause relevant workflow or global dispatch. Inspect rule version, duplicate keys, caps and pending provider acceptance. | Identify affected recipients, assess rights/incident obligations, reconcile receipts and replay only proven unsent, still-eligible work. |
| AI costs spike | Disable optional renders or lower future per-job caps; inspect generated/discarded variants, token usage and retries. | Reconcile reservation ledger to invoices. Resume only after fixing the workload cause. |
| Poor lead quality in one locality | Check denominator, duplicate buildings, source tracking, resident vs committee intent and cohort maturity. | Adjust offer/qualifier or reassign route as a bounded experiment. Preserve earlier campaign results and unknowns. |
| Lots of verified setups, low activation | Inspect real item readiness, invite path, flat mapping, role mix and support cases. Do one permissioned champion check per episode. | Document whether entry, product usefulness, data quality or another issue was observed, then evaluate the next comparable cohort. |
| Incorrect public claim or obsolete video | Pause queued derivatives, list exposed URLs and identify platform-specific correction/withdrawal options. | Reviewer issues corrected revision; record external changes, timestamps and any content that cannot be recalled. |
| Staff unavailable | Reassign due requests and bookings according to availability. Suppress appointment offers without capacity. | Preserve prior ownership and commitments. Founder decides if intake spend needs reducing. |

### 7.4 Cost model and purchasing rule

Procure server-side API access for unattended jobs under an organisation-controlled billing account. Budget any human authoring seats separately and verify contractual API entitlements for the chosen plan. Start with one provider adapter and compare alternatives on a fixed local evaluation set containing Telugu voice/transcription, code-switching, unsupported claims, payment questions and opt-outs. Measure approved answers, handoff accuracy, latency, operator correction minutes and total cost per resolved request. A cheaper model that generates more executive callbacks can cost more per onboarded building.

These are illustrative monthly workloads for one or two operators. Source prices were checked on **4 December 2026**. Maintain a dated rate card and replace the workload assumptions with invoice units each week. The figures below are in USD before tax. Record INR expenses separately and use the actual invoice or card conversion for the accounting period.

| Cost component | Example calculation | Estimated monthly charge |
|---|---|---:|
| Growth database, Auth, functions and Storage | A new Pro organization with one Micro project, within its allowances. If the existing paid organization already consumes its compute credit, one additional Micro project adds about $10 per full month. A continuously running paid staging project adds another compute charge. [Supabase pricing](https://supabase.com/pricing) · [Compute billing](https://supabase.com/docs/guides/platform/manage-your-usage/compute) | ~$25 standalone, or ~$10 incremental |
| Static PWA hosting | One option is Cloudflare Workers Static Assets. Requests served directly from static assets are free. Domain, dynamic workers and other services have separate billing. [Static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) | $0 for static assets |
| Copy, field assistance and brief generation | 600 Flash-Lite calls averaging 2,000 input tokens and 500 billed output tokens, including thinking. 1.2M × $0.25 + 0.3M × $1.50. [Standard text rates](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) | $0.75 |
| Optional generated stills | 40 images at 1024 × 1024 pixels × $0.0336, plus 40,000 prompt tokens × $0.25/M and 10,000 billed text/thinking tokens × $1.50/M. Count all variants. [Standard image rates](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite-image) | ~$1.37 |
| Optional generated video | Three 8-second 720p renders × 5,792 output tokens/s × $12/M, plus 4,000 input tokens × $1.50/M and 600 text/thinking output tokens × $9/M. A second take incurs a new render charge. [Standard video rates](https://aistudio.google.com/docs/pricing#gemini-omni-1.2-flash) | ~$1.68 |

The priced standalone components total **about $25.75/month** with text only, or **$28.80/month** with the example media workload. With an additional project on the existing eligible paid organization, the corresponding incremental amounts are about **$10.75** and **$13.80**. The founder still needs the following inputs for the pilot's cash budget and acquisition economics.

| Variable to enter | Calculation or evidence |
|---|---|
| Delivery and media | Billable WhatsApp deliveries by recipient market, category and rate tier × applicable rate plus any provider fees. Add email plan or send units, asset downloads/egress, domain, independent backups, monitoring, paid staging and taxes. Use the approved provider's current terms and invoices. |
| Acquisition | Actual ad spend, travel, print runs, field allowances and referral fulfillment. Allocate shared spend to cluster/campaign once. Keep committed and invoiced amounts separate. |
| People | Operator hours × actual loaded hourly cost. Show both cash acquisition cost and fully loaded cost per acquired apartment. Track engineering setup separately from ongoing acquisition. Preserve hours for founder-led fieldwork even when the immediate cash cost is zero. |
| Unit economics | Divide the appropriate cohort's allocated costs by its distinct acquired apartments or activated residents. Show the denominator, time window and unallocated spend. An empty denominator yields “insufficient data.” |

**Illustrative field budget in INR.** Suppose the founder allocates ₹2,400 for printing and ₹3,600 for travel in one month, with 20 attributable acquisitions. Cash field cost would be ₹300 per acquired building. Adding 40 operator hours at a hypothetical ₹200/hour gives ₹700 per building before channel fees, taxes and allocated infrastructure. At ten acquisitions the same inputs give ₹600 and ₹1,400 respectively. Replace every input with a receipt or time record. The example prices operator labour once and keeps the USD infrastructure subtotal separate until invoices are converted.

Before each paid call, reserve its maximum permitted cost atomically against workflow and monthly limits. Settle actual usage from the receipt, reconcile against invoices and hold unresolved reservations until investigated. Count retries, discarded variants and non-user-visible reasoning tokens. Alert at a founder-set utilization threshold, stop optional generations or sends at the approved cap, and leave CRM data entry and deterministic reporting available. Require a human to change limits. Track **cost per approved asset used**, substantial rewrite rate, minutes saved after review, and incremental activated apartments per campaign. Retire a generation workflow that adds review time without improving outcomes.

### 7.5 Requirements carried forward from Growth OS v1.1

| Earlier requirement | Authoritative location in this specification | Evidence for acceptance |
|---|---|---|
| Three workspaces, one business model, configurable actions | §§1.1–1.5, 5.1–5.5 | Weekly founder pack, policy simulation, one executive route and no paid apartment stage. |
| Marketing Studio, brand assets, editing, localisation and publishing | §§3.1–3.5 | Editable multilingual family, source dependencies, publication visibility and results. |
| Lead sources, ambiguous duplicates, contact permissions and mobile CRM | §§2.1–2.3, 4.1, 6.2–6.4 | Capture, duplicate, multi-contact, booking and mobile failure tests. |
| WhatsApp, intent, stage messaging and reliability | §§2.3, 5.2–5.4, 6.5 | Requested reply, opt-out, uncertain-send recovery and human escalation. |
| Event orchestration, AI governance and central cost controls | §§5.1–5.5, 6.1–6.3, 7.4 | Policy version, replay proof, model quality and budget reservation tests. |
| Household adoption, resident lifecycle, retention and referrals | §§4.2–4.4, W07–W10 | Existing/new cohort, maturity, referral, role-aware lesson and recovery tests. |
| Discover resident/vendor lifecycle and revenue per active apartment | §4.5, §§6.3–6.4, QA23 | Release gate, source settlement, refund proof and reconciled attribution. |
| Security, environments, APIs, analytics, operations and phased build | Chapters 6–7 | Isolation and restore drills, capability canaries, metric reconciliation and named release owners. |

**Decisions required before live execution.** Founder sets actual budget and catchment, confirms permitted approval delegation, the business verification gate and who reviews Telugu. Product owner verifies deployed event mappings, data purposes, membership/household denominators and source freshness. Karthik confirms account ownership, production scopes, recovery readiness and enabled channels. Each owner records a decision date, effective version and fallback. Build and test the specified workflows with synthetic fixtures while those production-specific decisions are pending.
