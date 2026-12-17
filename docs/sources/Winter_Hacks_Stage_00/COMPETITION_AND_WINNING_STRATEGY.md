# Winter Hacks 2026 | Competition and Winning Strategy

**Team:** Code Blooded · **Version:** 1.0 · **As of:** 2026-12-07 IST · **Stage:** 00 · **Status:** Pending team approval

> Decision boundary: competition analysis only. No candidate selection, project repository, implementation, project-specific training or deployment has been undertaken. This document is planning material, not an organiser-issued rulebook.

## Contents
1. Evidence and competition facts
2. Eligibility and enforceable rules
3. Timeline and prizes
4. Amazon interview conditions
5. Judging and internal scoring
6. Strategy, execution and demo
7. FAQ, contradictions, open decisions and approval

## 1. Evidence and competition facts

### Source hierarchy and register

| ID | Source | Scope / evidence status |
|---|---|---|
| S1 | [Winter Hacks overview](https://www.wemakedevs.org/aws/winter) | Public event-specific scope, dates, judging, FAQ and resources; inspected 7 Dec |
| S2 | [Winter Hacks rules](https://www.wemakedevs.org/aws/winter/rules) | Full common rulebook; states updated 30 Nov 2026; inspected 7 Dec |
| S3 | [Bharat Builds Tour](https://www.wemakedevs.org/aws) | Tour registration, rewards, verification FAQ; inspected 7 Dec |
| S4 | Supplied `About(20261207-164017).pdf` | Four rendered pages inspected; historical authenticated registration snapshot plus overview |
| S5 | [Winter Hacks credits form](https://www.wemakedevs.org/forms/winter-hacks-credits-request) | Team credit request, not general rule authority |
| S6 | [Code of Conduct](https://www.wemakedevs.org/coc) | Linked policy; page accessed, event-specific consequences in S2 |
| S7 | [First Commit winners](https://www.wemakedevs.org/aws/first-commit/projects) | Earlier event outcomes, not Winter Hacks rules |
| S8 | [Environmental Hacks winners](https://www.wemakedevs.org/aws/env/projects) | Earlier event outcomes, not Winter Hacks rules |
| S9 | [AWS Free Tier FAQ](https://aws.amazon.com/free/free-tier-faqs/) | AWS account/credit conditions, not event eligibility |

Use S2 for rule enforcement, S1 for event-specific terms, authenticated portal for field-level instructions, written organiser clarifications for ambiguity. Never allow past-event conventions or generic AWS guidance to override current rules. Public pages were inspected, not authenticated or independently timestamped snapshots. Recheck immediately before build and submission.

### PDF review log

The directive mentioned a different filename ending `160526`; the actual uploaded file ends `164017`. All four pages were rendered at 160 dpi and inspected visually. No OCR-only interpretation was used.

| Page | Verified contents | Limitation |
|---|---|---|
| 1 | Registration panel: Code Blooded, 2/4 confirmed, one pending invitation, 4,727 registered; submission opening 20 Dec 08:00, team locked after submission; dates, format, prize amounts and interview pitch | Not live roster; no team access code or member details reproduced |
| 2 | Open theme, local/cloud AWS paths, six optional ideas, four named past winners, learning links, schedule | Not formal rules or exact service requirements |
| 3 | Student verification, $579 rewards, AWS Free Tier, five criteria, FAQ headings | Accordion answers not visible; recovered from S1 |
| 4 | Remaining FAQ headings, Discord and Builder Center community, check-in | No expanded FAQ or private announcement text |

### Event fact sheet

Winter Hacks is the third Bharat Builds Tour hackathon, organised by WeMakeDevs in collaboration with AWS Builder Center. It is free to enter, fully online across India, open theme, and accepts individuals or teams of up to four. Students must be enrolled at an Indian university and at least 18. A project may be an agent, app, developer tool, game or other useful software; winter is inspiration rather than a requirement. There is no official requirement for LLMs, multiple agents, a paper, or a particular framework. AWS integration is required and must be shown in the video. (S1–S4)

## 2. Eligibility and enforceable rules

The following is a paraphrased control register, with internal controls added separately. Read the linked full rules before entering.

| ID | Rule / official condition | Internal verification |
|---|---|---|
| R01 | University student in India, 18+; each member qualifies independently | Confirm enrollment and age privately; no sensitive records in public repo |
| R02 | Each individual has own WeMakeDevs account and Builder Center profile | Each member signs in and confirms identifiers match |
| R03 | Tour registration once, check in for each event; earlier participation allowed | Confirm Winter Hacks registration/check-in individually |
| R04 | Enrollment verification required; an open SheerID case permits entry, submission and prize consideration while resolved | Save case status privately; complete verification before start for recruitment |
| R05 | Organisers, judges, people helping run tour, WeMakeDevs/AWS staff may participate but cannot win prizes | Disclose conflict to organiser if relevant |
| R06 | Teams of 1–4, different universities/cities permitted; one team/person/event, one submission/team | Final roster and submitter confirmed |
| R07 | Build only after official start; old projects, including rewrites, ineligible | No project-specific implementation until 17 Dec 08:00 IST |
| R08 | Licensed libraries, frameworks, APIs, starter templates allowed; judged on event work | Prior-work inventory, version, license, attribution, modifications |
| R09 | Actual AWS usage must appear in demo; local qualifying tools permitted | Trace service to feature and record execution |
| R10 | Free Tier valid; additional credit request available | Verify credit balance and account limitations, no unapproved paid provisioning |
| R11 | AI coding tools allowed, list actual tools in writeup | Keep AI disclosure contemporaneously |
| R12 | Original work; credit and license all external material | License check on source, datasets, models, assets, templates |
| R13 | Creators retain project rights; entry permits WeMakeDevs/AWS to feature project and team name | Team approves publicity and avoids sensitive material |
| R14 | Public repository, YouTube video and short writeup | Verify all three before submitting |
| R15 | YouTube public/unlisted, strictly under 3 min, signed-out playback | Target 170 seconds; independent playback check |
| R16 | Event-specific form, strict deadline, no late submissions | Submit with 4-hour internal buffer; retain receipt |
| R17 | Only submitted evidence scored; no live call/demo | Feature-to-video timestamp and repository evidence matrix |
| R18 | Same panel and criteria, decisions final, scores not published/discussed | No reliance on private judging or score appeals |
| R19 | Copying, disguised old work or inconsistent Git history disqualifies whole team | Authentic chronology; never alter dates or falsely attribute work |
| R20 | Winner announcement on event page and email, registered details used | Check accurate registration/contact data |
| R21 | Code of Conduct throughout event and channels; harassment/cheating/abuse may end participation without appeal | Respect collaborators; report issues privately via Discord/email |
| R22 | Fast-track separate and conditional (see section 4) | Verify graduation year, registration details, profile, student verification before event |

### Preparation boundary

Allowed: reading papers, comparing products, discussing concepts, drafting non-executable architecture plans, researching datasets/licenses and independently practising unrelated AWS exercises. Forbidden by our conservative control: actual project repo, app code, trained project-specific weights, deployment, reusable project-specific implementation before start. Ask organisers in writing about generated implementation specifications, project-specific test fixtures, dataset preprocessing and design assets if they approach the boundary. Do not try to make early work look new with rewritten commits. If ambiguity persists, defer the artifact until the clock opens.

During event: create `PRIOR_WORK_AND_AI_DISCLOSURE.md` containing component, author, URL, version, license, purpose, modifications, original work, actual use date, AI tools, commit and disclosure status. Never expose API keys, private data or registration codes. Maintain individual contributions through meaningful work, not commit-count optimisation.

## 3. Timeline and prizes

| Milestone | IST | Status |
|---|---|---|
| Preparation | 7–16 Dec | Internal plan; no implementation |
| Start | Thu 17 Dec 08:00 | Official S1 |
| Early vertical slice | Thu 17 Dec 12:00–14:00 | Internal target |
| Core workflow | Fri 18 Dec | Internal plan |
| Evaluation, integration, demo prep | Sat 19 Dec | Internal plan |
| Submission form opens | Sun 20 Dec 08:00 | Screenshot S4, recheck |
| Release freeze | Sun 20 Dec 13:00 | Proposed |
| Submit target | Sun 20 Dec 20:00 | Proposed |
| Final deadline | End of Sun 20 Dec (21 Dec 00:00 boundary) | Official S1; do not submit at boundary |

88 elapsed hours = 16 hours on Thursday + 72 hours Friday–Sunday. It is not an 88-hour work allocation per person. Provisional plan: ~10 focused hours Thu, 11 Fri, 10 Sat, 7 Sun per person, with sleep, meals and buffer. Two members imply ~76 person-hours, three ~114, four ~152; illustrative, not confirmed availability. Scope P0 for two members unless roster changes and commitments are confirmed.

| Award | Count | Amount |
|---|---:|---:|
| First | 1 team | $3,000 AWS credits |
| Places 2–8 | 7 teams | $1,000 credits each |
| Total | 8 teams | $10,000 credits |

The advertised INR 10 lakh figure is the organiser's description, not a guaranteed currency conversion or cash payment. Certificates for project submitters and winners; standout projects may appear in wrap-up blog. No published award date, prize redemption deadline or credit distribution method was verified. The tour-wide INR 1 crore claim and previous cash/gadget prizes are not Winter Hacks prizes.

Historical screenshot registration of 4,727 refers to people, not teams or valid submissions. Do not estimate first-place odds from it.

## 4. Amazon fast-track interview conditions

Official rules S2 sections 06 and 08 are authoritative. Target cohort: students in specified degree programs expecting graduation 2027 (final year) or 2028 (pre-final). Up to ten individuals may be put forward per hackathon, potentially fewer or zero. The project substitutes for screening, not the full selection process. Registration/profile details must be accurate and enrollment verified before the event. The actual degree-program list and detailed minimum criteria are communicated to shortlisted students, so confirm eligibility rather than assume it.

| Term | Meaning / consequence |
|---|---|
| No employment guarantee | Standard Amazon evaluation remains mandatory |
| Business requirements | Open roles and headcount at scheduling determine availability |
| Eligibility | Relevant degree/cohort, minimum requirements, no active disciplinary action |
| Selection | Evaluation panel discretion, final and binding; no correspondence/appeal |
| Validity | Accept and use opportunity within notified window or it lapses |
| Sponsorship/relocation | No automatic commitment on visa, moving or compensation |
| Modification | Amazon can pause, change or withdraw opportunity |
| Data usage | Participation permits sharing project and personal details with recruitment team |
| Non-transferability | Applies only to named selected individuals |
| Separate decisions | Prize status neither necessary nor sufficient for interview |
| Maximum | Ten is a ceiling per event, not a quota or promise |

### Independent engineering excellence strategy (not official Amazon rubric)

For each contributor prepare a 90-second explanation and deeper technical defence: actual owned modules, algorithm/data structure, architecture alternatives, test they wrote, failure discovered, measured latency or correctness, security/cost trade-off, and authentic PR/commit references. Evaluate on technical ownership, algorithmic reasoning, reliability, reproducibility, AWS decision quality, collaboration and communication. Do not guess private recruitment thresholds or claim interview entitlement.

## 5. Judging and internal scoring

S1 lists five qualitative criteria, with no numeric weights observed. Adopt the directive's **internal** weights provisionally. Score 0–10 on each criterion; compute `sum(weight_percent * score / 10)` out of 100. A score is a forecast until evidence is measured. Gate failure means reject or revise, not compensate with other scores.

| Criterion | Wt | 0–3 | 4–6 | 7–8 | 9–10 evidence target |
|---|---:|---|---|---|---|
| J1 Idea/impact | 25 | Vague or duplicate | Clear but weakly validated | Specific workflow and comparator | Significant problem, evidence and defensible measurable benefit |
| J2 AWS | 20 | Token mention / no run | Working but weak rationale | Necessary integration and appropriate design | Visible real execution, architectural reasoning, reliable cost/security controls |
| J3 Design/usability | 15 | Confusing or broken | Understandable main path | Coherent responsive workflow | Independent user can complete task; polished states, accessibility, readable evidence |
| J4 Execution | 25 | Mock or incomplete | Partial actual flow | Working full path, tests | Repeatable live functionality, meaningful baseline, robust failure handling |
| J5 Demo | 15 | Unclear or unavailable | Explains concept | Clear visible flow and AWS | Under 180 sec, concise actual before/after evidence, signed-out playback |

Mandatory gates: eligibility, original build window, actual AWS path, legitimate data/model access, significant problem, security/safety, four-day scope, hardware/budget, measurable evaluation, reliable recorded demo. Stage 04 sensitivity profiles (J1/J2/J3/J4/J5): equal 20/20/20/20/20; impact 40/15/10/20/15; AWS 20/40/10/20/10; execution 20/15/10/45/10; design 20/15/35/20/10; demo 20/15/15/20/30. Proposed risk adjustment: multiply weighted score by an independently justified completion confidence (0–1), show both values and uncertainty; do not claim statistical calibration.

### Evidence traceability template (populate after selection)

| Criterion | Feature/requirement | Evidence type | Demo location | Owner | Gate |
|---|---|---|---|---|---|
| J1 | Primary workflow | Before/after, baseline metric | 15–35 and 35–100s | TBD | User problem and measurable outcome |
| J2 | Qualifying AWS component | Actual logs/output + diagram | 100–130s | TBD | Runtime proof |
| J3 | Main journey | Browser task completion, states | 35–100s | TBD | No nonfunctional controls |
| J4 | Innovation + integration | Tests, comparison, failure cases | 35–100,130–155s | TBD | End-to-end and reproducible |
| J5 | Recorded demo | Video link/playback, duration | Entire video | TBD | Strictly <180 sec |

## 6. Execution and demonstration strategy

Strategy inference, not organiser promise: choose a narrowly defined user pain and one hard technical problem with an objective comparator. AWS should contribute to that path (not decorative hosting alone if a deeper integration is feasible), and UI should make its benefit obvious. Prioritise evidence over breadth. AI optional; deterministic methods should control constraints and safety when appropriate. Choose a manageable, measurable MVP with clear failure modes and a local fallback that itself qualifies or with explicit organiser acceptance.

```mermaid
flowchart LR
  A[Competition gates] --> B[Research and candidate comparison]
  B --> C[Novelty and feasibility review]
  C --> D[Approved architecture and scope]
  D --> E[Build only after official start]
  E --> F[Early vertical slice]
  F --> G[Core workflow and evaluation]
  G --> H[Independent audit]
  H --> I[Recorded proof and submission]
```

### Four-day internal plan

- Thu: after start, create repo, establish contracts, validate account and hardest dependency, deliver frontend → backend → real AWS/algorithm → visible result in 4–6 hours. If service unavailable by target, select approved fallback; no idle waiting. End day with repeatable deployment or local qualifying run.
- Fri: complete core innovation, data pipeline, persistence and main interaction; integrate throughout; stop adding optional functionality if P0 unfinished.
- Sat: freeze P0 by noon if possible, measure comparator and core performance, fix failure states, audit security, cost and accessibility; reserve recording time.
- Sun: independent smoke/e2e and real AWS verification; freeze release, record/export/verify video and repository, submit by internal deadline. If a feature fails, remove from claims and disclose limits; no fake evidence.

Provisional ownership: two people split intelligence/data/backend versus frontend/cloud/release, both integrate and review. Three people split core intelligence, backend/AWS, product UX/evaluation. Four add dedicated evaluation/integration/security/release owner. Actual assignments wait for roster, availability and skills confirmation. Avoid long-lived branches; integrate on shared contracts daily. Reserve sleep; no continuous overnight work.

### Video storyboard (proposed 170 seconds)

| Seconds | Evidence |
|---|---|
| 0–15 | Who has problem; one clear hook |
| 15–35 | Current workflow and failure |
| 35–100 | Real end-to-end action and innovation |
| 100–130 | AWS role, architecture, actual request/log/result |
| 130–155 | Measured baseline comparison and limitations |
| 155–170 | Differentiation, impact and closing |

Capture actual execution; clearly label synthetic examples or replay. No live judging fallback. Test signed-out YouTube playback, repository access, video runtime, subtitles, legibility and absence of secrets. Include short writeup: problem/user, build/innovation, AWS role, measured results, attribution and AI coding tools. Do not assume slide deck, live URL, or specific character limits mandatory; inspect authenticated form when available. If deployed, share verified link where appropriate. Never submit without team approval.

## 7. FAQ and unresolved decisions

### FAQ coverage (S1, S3, S2)

| Question | Verified answer / qualification |
|---|---|
| Online or physical? | Winter Hacks entirely online in India; no travel required |
| Who? | University students in India, 18+ |
| Theme? | Open, AWS and new-build rules apply |
| Prizes? | Eight team credit awards; separate interviews |
| Interview mechanism? | Project screening substitution, terms in S2 section 08 |
| Dates? | 17 Dec 08:00 to end of 20 Dec IST |
| Need AWS experience? | No; learning resources and community available |
| How avoid paying? | Eligible Free Tier and local path; additional credits conditional |
| Team size? | 1–4; cross-campus allowed |
| Entry cost? | Free; AWS consumption may cost money |
| Prior event? | May enter again; check in individually |
| Certificates? | Submit a project; winners also get certificates |
| Can build early? | No actual project development; learning/planning/practice allowed |
| Verification failure? | Alternate clear current enrollment docs, contact SheerID support; open-case exception for prizes |
| Help? | [Official Discord / space links on overview](https://www.wemakedevs.org/aws/winter#faq), contact@wemakedevs.org |

### Contradiction and ambiguity register

| ID | Issue | Resolution / required action |
|---|---|---|
| C01 | Directive filename differs from actual upload | Used actual four-page PDF; no content substituted |
| C02 | Overview states ten interviews; formal rules allow zero | S2 governs; use up to ten |
| C03 | Overview student verification required; rules permit open cases | Prize participation exception; recruitment requires verification before event |
| C04 | AWS $200 headline vs conditional earning/account restrictions | Use AWS FAQ and actual account balance |
| C05 | Credits form encourages building already | Formal time rule wins; request clarification in writing, do not implement early |
| C06 | PartyRock and LocalStack under local open-source heading | Not all examples AWS-owned/offline; confirm exact path, see AWS companion doc |
| C07 | Public page countdown renders zero despite explicit future schedule | Trust absolute dates; dynamic countdown not authoritative |
| C08 | Rulebook says up to 3 minutes and specifically under 3 | Strictly under 180s; 170s target |
| C09 | Registered screenshot vs public check-in button | Public crawl is unauthenticated; roster and check-in need live user confirmation |
| C10 | Previous events offered hybrid build days and longer artifacts | Winter rules only; do not carry earlier allowances over |

### Open questions and blockers

| Priority | Question | Owner / action |
|---|---|---|
| P0 | Current confirmed member count, outstanding invitations, hours and skills? | Team lead to confirm before assignment |
| P0 | Each member's age, current enrollment, profile and case status? | Each member confirms privately |
| P0 | Graduation year and specified degree eligibility? | Each interview-seeking member verify; detailed Amazon conditions not public |
| P0 | Written permission for scope of pre-build docs, project-specific fixtures/assets? | Ask organiser; defer borderline work |
| P0 | AWS account owner, plan, region, available credit, service eligibility? | AWS owner; no passwords shared |
| P1 | Credit form deadline, delivery, expiry, whether paid plan required? | Ask organiser and verify AWS terms |
| P1 | Exact submission fields, link requirements, team lock, judging/award dates? | Check authenticated portal when opens |
| P1 | Are local examples such as PartyRock accepted alone? | Written organiser clarification if candidate depends on it |
| P1 | Additional organiser announcements or numeric criteria weights? | Check Discord/Builder Center; private posts not inspected |

### Pre-event agenda and approval

7–9 Dec: Stage 00 approval, Stage 01 AWS/winner deep dive, then Stage 02 industry/academic research. 10–11 Dec: generate 25–40 substantial candidates, feasibility/ranking. 12–13 Dec: novelty challenge, improve and re-rank, select only after explicit approval. 14–15 Dec: AWS feasibility and general documentation, design. 16 Dec: cross-document freeze, phase planning, team readiness and written rule confirmation. 17–20 Dec: authorised implementation and submission. All future dates and scopes are planning targets, not commitments.

**Stage 00 decision:** proceed to Stage 01 only upon approval. No winner candidate recommended or scored yet. See [AWS requirements](AWS_REQUIREMENTS_AND_RESOURCE_ANALYSIS.md) and [official ideas/winner evidence](OFFICIAL_IDEAS_AND_PREVIOUS_WINNERS.md). Current official sources support open theme, local/cloud options, build-window rule and five qualitative criteria. Unverified authenticated data, announcements and credit/account readiness remain open.
