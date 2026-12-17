# Previous Winners — Deep Competitive Analysis

**Code Blooded | Winter Hacks 2026 | Stage 01 | v1.0 | 7 December 2026**

**Purpose:** understand the standard of delivery, not replicate a winner. No idea is selected. [Technology landscape](AWS_TECHNOLOGY_AND_INNOVATION_LANDSCAPE.md) · [Feasibility](AWS_FEASIBILITY_AND_STRATEGIC_OPPORTUNITIES.md).

## Contents
1. Evidence methodology and coverage
2. First Commit: seven awarded projects
3. Environmental Hacks: seven awarded projects
4. Broader competition and non-winning work
5. Comparative patterns and negative evidence
6. Applying lessons to judging and technical defence
7. Source and limitations register

## 1. Evidence methodology

Official leaderboards establish awards, team names, linked repositories and published live addresses. Organiser recap establishes the reported attendance and public observations. Repository README files and linked documentation establish what authors claim to have built and how they describe architecture; they do not independently establish functionality, performance or competition-time commit state. Live URLs and video links listed below are sourced from these pages; video playback and live execution were not independently tested. No code copied, cloned, deployed or executed. Current default branch can include post-event changes.

| Evidence level | Meaning |
|---|---|
| A | Official result/organiser observation |
| B | Accessible repository, technical README or documentation |
| C | Published link/title or author claim without additional corroboration |
| U | Unavailable, untested or insufficient evidence |

Source scope: all 14 project awards (not separate blog prizes); 12 accessible repositories; 2 inaccessible. This is a targeted public-document audit, not a comprehensive line-by-line source audit of every entry. No individual judge scoring sheets found. Use award listings to resolve conflicting prize claims.

### Historical benchmark

[First Commit official recap](https://www.wemakedevs.org/blogs/first-commit-hackathon-recap-and-whats-next), dated October 7, reports 13,667 signups, 4,270 teams and 1,180 submissions for September 17–20. Seven main project awards represent approximately 0.593% of submissions; this is not a forecast or probability for Winter Hacks. Strands workshop participation and widespread agent projects were noted by the organiser. [Environmental Hacks](https://www.wemakedevs.org/aws/env) took place October 8–11 with three environmental tracks. A verified total submission count was not established for that event.

## 2. First Commit (September 17–20, 2026)

Official awards: [leaderboard](https://www.wemakedevs.org/aws/first-commit/projects). Main awards: Suraksha (Ship It, first), Beacon (Build It, second), CampusEvac (Best UI, third); four runners-up. Winter Hacks has its own awards, so do not reuse earlier category rules.

### 2.1 Suraksha — StarBugs — First prize

[Code](https://github.com/harshendram/firstcommit-hack) · [Published deployment](https://suraksha.d2dqtm6sqego9a.amplifyapp.com) · [Official recap](https://www.wemakedevs.org/blogs/first-commit-hackathon-recap-and-whats-next). A+B.

**Problem and product:** elderly people may need assistance without constant surveillance or repeated family intervention. The project separates the parent's companion interface, family view and nearby helper role. Watch, tablet and web are different surfaces; consent and escalation are central.

**Reported architecture:** Amplify/Next.js and Cognito users; API Gateway HTTP API; Lambda containerised FastAPI, proactive worker and escalation tasks; DynamoDB state; Step Functions for escalation; EventBridge scheduling; Bedrock agent calls; Cedar policy; ECR, Secrets Manager and CloudWatch. Wear OS client provides device signals. Repo has `ally/`, `web/`, `infra/`, `wear-os/`, docs and scripts; CDK and test/smoke instructions are present. Public build story and architecture diagram linked from README.

**Workflow:** device/check-in signals → risk/context computation and agent assistance → policy-based consent checks → notify appropriate person → acknowledgement and escalation. Parent privacy view and separate responder interfaces give visible user-facing meaning to policy. [Build story](https://github.com/harshendram/firstcommit-hack/blob/main/docs/suraksha-build-story.md) is an indicated README path; branch/path availability should be reconfirmed before reuse.

**Contribution and competitive interpretation:** separate affected person and operator is more thoughtful than a generic health dashboard. The organiser specifically highlighted the complexity of designing for two distinct people. Deterministic escalation and role separation demonstrate real engineering. Do not interpret that observation as official per-criterion score.

**Limitations and challenge:** wearable availability, sensor validity, false alarms, consent accuracy, delivery/recovery, offline devices, safeguarding and protection of health data require evidence. Do not infer medical validation from the prize. Repository mentions legacy Rakshak plumbing; no judgement on its origin or event eligibility is made. We cannot establish exact submission commit or independently verify that all routes and hardware work. Learn from workflow design, not copy the app.

### 2.2 Beacon Night Shift — CoffeAndCode — Second prize

[Code](https://github.com/Prashant-thakur77/Beacon) · [Published console](https://6die6lduac6ipxkeg73nxsuvpu0yzkim.lambda-url.us-east-1.on.aws/) · [Official recap](https://www.wemakedevs.org/blogs/first-commit-hackathon-recap-and-whats-next). A+B. README links film, deck, safety/architecture documentation and local quickstart; current film is listed as 4:48, so do not treat it as evidence of the original compliant submission duration.

**Problem:** an on-call engineer needs rapid, evidence-driven diagnosis and safe remediation. Broad autonomous agent privileges create unacceptable risk.

**Reported architecture and technical contribution:** Bedrock-assisted diagnosis, cloud event/log evidence, CloudTrail and configuration drift; independent deterministic gate; dry-run, explicit spoken approval, allowlisted action, post-condition check and source fix/PR workflow. README describes a narrow set of faults/actions (security-group drift and ECS service problems), not unrestricted recovery. Voice/transcript integrates AssemblyAI; Lambda-hosted console, CI and local mode documented. `docs/architecture.md`, `docs/safety.md`, `docs/human-runbook.md` describe separation of model, gate and execution; no test execution independently performed.

```mermaid
flowchart LR
 E[Incident evidence] --> M[Model diagnosis]
 M --> P[Proposed action]
 P --> G{Allowlist + dry run + approval}
 G -->|yes| X[Scoped remediation]
 G -->|no| R[Refuse / human runbook]
 X --> V[Verify postcondition]
 V --> A[Audit / source change]
```

**Competitive interpretation:** product's intelligence is a narrow, visible workflow instead of free-form infrastructure automation. Organiser describes diagnosis, dry-run and spoken approval. One-person implementation indicates narrow scope can be competitive, not that arbitrary agent projects are easy.

**Limitations:** simulated vs actual environment must be distinguished. Cannot establish fault detection coverage, false positives, robust speech consent, full rollback, or safety of all real operations. An interrupted or spoofed approval needs careful treatment. No production permissions for a demo; use sandboxed synthetic faults and explicit actions.

### 2.3 CampusEvac — 3 BUILDS — Third prize / Best UI

[Official award and links](https://www.wemakedevs.org/aws/first-commit/projects) · [Linked code](https://github.com/AfreenInnovates/campus) (inaccessible in research) · [Published frontend](https://main.d3skpx6qxc85hh.amplifyapp.com) · [Organiser recap](https://www.wemakedevs.org/blogs/first-commit-hackathon-recap-and-whats-next). A+C; architecture U.

**Problem and product:** ordinary evacuation drills disrupt operations and often fail to train the coordinator role. Organiser describes a two-player browser exercise: one navigates a simulated smoke-filled building while the other sees an overhead view, verifies progress and guides them. Progress depends on collaboration.

**Contribution:** asymmetric user experience makes role interaction meaningful, and visual interaction conveys the problem without requiring an LLM. Award is strong evidence that design quality matters. Amplify hostname establishes a published AWS-hosted address, not full infrastructure topology.

**Unknown:** actual engine, networking architecture, synchronisation, AWS backend, source implementation, tests and demo playback. No speculative stack assigned. It is a training simulation, not emergency navigation guidance. Learn from core interaction design and meaningful roles.

### 2.4 Magpie — VOXTON — Runner-up

[Code](https://github.com/akkki007/magpie) · [Published app](https://magpie.akkki.tech) · [Award](https://www.wemakedevs.org/aws/first-commit/projects). A+B.

**Problem:** finance workspaces combine modelling, reconciliations and uncertain cash positions; manually matching records is laborious and error-prone.

**Reported product:** landing, design tokens, auth, editable modelling grid with undo/scenarios, AST formula evaluator, Postgres persistence, synthetic reconciliation batch and deterministic matcher. Repo reports 11,258 synthetic records, 100% precision and 98.6% match rate for the deterministic stage; unresolved links are held for judgement. Author explicitly says the AI adjudication tier had not run against a live model in the described status. These are author-reported synthetic results, not evidence of real-world financial accuracy. AWS-specific implementation details are not fully established in the inspected excerpt; consult the repository's deployment/configuration files before comparing exact services.

**Lesson:** use labelled examples, deterministic first pass, uncertainty and exception review; make data edits persist. Avoid claiming AI matching works if the live model path is not verified. Use read-only financial demo data, not actual money movement.

### 2.5 FreshTrace — Powerpuff Girls — Runner-up

[Code](https://github.com/RakshitChaturvedi/FreshTrace) · [Video](https://www.youtube.com/watch?v=2fs2fxV5wJw) · [Published dashboard](http://freshtrace.s3-website.ap-south-1.amazonaws.com) · [Official award](https://www.wemakedevs.org/aws/first-commit/projects). A+B.

**Problem:** static expiry dates do not capture cold-chain conditions and spoilage trends. Repo documents ESP32-S3 with SGP41 gas and BME280 environment sensors, cloud telemetry and biochemical/Arrhenius-style estimation of remaining shelf life.

**Reported AWS:** IoT Core with MQTT/TLS device credentials, SQS pipeline, cloud processing, S3-hosted React/Vite dashboard; local SQLite and simulated telemetry path. Directory structure includes firmware, configs, data, frontend, src, scripts and architecture artifacts. It supplies a replay utility for offline benchmarking and contribution descriptions by member.

**Differentiation:** sensing + model + operational visualisation; not simply chatbot or static expiry tracker. Need actual food-specific calibration, environmental confounder analysis, external validation and safety disclaimers. VOC signals alone do not establish food safety. Do not treat claims of zero data loss as verified. Official leaderboard marks runner-up; repository heading claims second prize. Official status governs this report. The HTTP S3 website address should not be imitated for sensitive workloads; use HTTPS.

### 2.6 Expressive Captions — Need sleep — Runner-up

[Code](https://github.com/sept1st2c/Daks-caption_VoiceAgent-video-editing) · [Published app](https://4ofryng45bbr7en765off7otja0yuamo.lambda-url.ap-south-1.on.aws) · [Award](https://www.wemakedevs.org/aws/first-commit/projects). A+B.

**Problem:** manual caption and overlay editing is repetitive; creators want meaningful expressive edits rather than raw transcripts. Repo describes React/Vite/Tailwind/shadcn editor, FastAPI pipeline, LiveKit speech worker, Bedrock tool loop, shared project schema and Remotion export, Terraform AWS infrastructure. Docker local mode uses bundled video/captions fixture. Transcribe streaming access issues are explicitly discussed; fallback speech provider documented.

**Strength:** an editable timeline with validated operations, shared contracts and real export path is stronger than a text-only creative assistant. Bundled demo fixture is useful for UI testing, not proof of inference. Audit history and docs provide visible engineering decisions.

**Negative evidence:** repo acknowledges unauthenticated API, single export concurrency, jobs lost on API restart, limited real-microphone testing, and borrowed Bedrock/Transcribe credentials in its deployment. Do not imitate any of those. Use scoped account access, durable job state and real mic/accents test. It is evidence that awards do not imply production readiness.

### 2.7 Factcade — Mohammed Ali Khan — Runner-up

[Linked code](https://github.com/Alikhan207/Factcade.git) (unavailable via retrieval) · [Published app](https://main.duvf6xc7vuvld.amplifyapp.com) · [Official listing](https://www.wemakedevs.org/aws/first-commit/projects). A+C; architecture U.

**Product description:** official title identifies an AI operations copilot for factories. Target operator and detailed workflow, model, data pipeline, AWS services other than published hosting hostname, metrics and demo are not confirmed. Do not infer machine telemetry, predictive maintenance or safety automation from the title alone.

**Lesson:** industrial operations is a competitive domain worth exploring, but no architecture or novel contribution claim can be supported for this entry without further evidence. Avoid inventing comparisons.

## 3. Environmental Hacks (October 8–11, 2026)

[Official leaderboard](https://www.wemakedevs.org/aws/env/projects) and [event brief](https://www.wemakedevs.org/aws/env). Three track winners and four runners-up. All seven linked code repositories were accessible at README level.

### 3.1 JunkSnap — OpenCode — Waste and Energy winner

[Code](https://github.com/Girish-Garg/JunkSnap) · [Video](https://youtu.be/cdspylgoFm4) · [Web](https://junksnap.coehemang.dev) · [Android release](https://github.com/Girish-Garg/JunkSnap/releases/latest). A+B.

**Problem:** waste reports are noisy, duplicated and hard to route to responsible civic bodies. Product provides photo/video capture, verification, site aggregation, location and community confirmation with public reporting workflow.

**Reported architecture:** React/MapLibre web on Amplify, Tauri Android app, Cognito, CloudFront/ALB; EKS Auto Mode for API/worker/ML and cron workloads; ECR images; private S3/KMS originals, blurred derived images; SQS retry/DLQ; Bedrock for selected summaries/judgement. On-device YOLO with cloud fallback. Shared JSON schema and fixtures under `contracts/`, infra and Kustomize configuration, model evaluation and architecture documentation. Repo describes grouping nearby same-type reports within 20m and community verification by ten people; these thresholds are design choices, not generally validated values.

**Competitive contribution:** perception + privacy + spatial de-duplication + civic action; every stage supports the user problem. Explicit idempotency and dead-letter handling support execution criterion. Repo declares AGPL-3.0 and Ultralytics licensing; Claude Code usage disclosed. Treat these as evidence of disclosure, not permission to reuse arbitrary code. Do not select EKS merely because the winner used it: three-person team and workload differ. Tests, classifier performance, blur efficacy and local-government outcome not independently validated. False civic accusations and privacy must be handled with review and appeal.

### 3.2 The Vayu Project — Harsh Kumar — Air winner

[Code](https://github.com/hrsh-kr/the-vayu-project) · [Published app](https://d3lmq1mze2gup3.cloudfront.net) · [Award](https://www.wemakedevs.org/aws/env/projects). A+B.

**Problem:** city-level air quality statistics do not tell people what to do at places important to them. Repo describes North India/Delhi personalised environmental information, a Bluetooth measurement unit and cleaner prototype.

**Reported AWS:** CloudFront frontend, Lambda, DynamoDB, Bedrock and Polly. Grounded explanation layer rather than arbitrary health advice. Repository explicitly separates as-built state, agent boundaries, safety, claims, cost, purifier and measurement unit docs, live checklist and video instructions. Inspect `docs/AS-BUILT.md`, `docs/claims.md`, `docs/architecture.md` and `docs/AGENT-BOUNDARIES.md` via README.

**Contribution and caveats:** combines public data, device evidence and place-oriented user decisions. Do not conflate prototype airflow with verified purification effectiveness. Sensor calibration, geographic coverage, health claims and model attribution require independent evaluation. No direct video URL identified in inspected README; official listing and video-plan docs are available.

### 3.3 WristHeat — Sher — Heat and Water winner

[Code](https://github.com/varad-oss/wristheat) · [Video](https://youtu.be/km2n0f3IRJk) · [Published app](https://vvs0o13cs4.execute-api.ap-south-1.amazonaws.com) · [Labelled simulation](https://vvs0o13cs4.execute-api.ap-south-1.amazonaws.com/demo). A+B.

**Problem:** heat strain can worsen during outdoor activity and supervisors may not see who needs intervention. Wear OS streams heart rate; weather context and physiological algorithms estimate risk; individual/group dashboards and escalation workflow follow.

**Reported method:** ECTemp Kalman filter and Physiological Strain Index, Liljegren WBGT forecast. AWS HTTP API/Lambda ingestion, DynamoDB, Step Functions Standard escalation, EventBridge refresh, SNS emails, Polly bilingual audio, Bedrock fact-based report with template fallback, Cognito groups, CloudWatch/X-Ray, CDK. Simulator/replay is clearly labelled. Pure Python engine independent of AWS, golden-value tests, CDK assertions, UI tests and smoke instructions in README.

**Contribution:** separation of domain science from model explanation. A state machine supports acknowledge, escalation and confirmed recovery; different roles have access boundaries. Demonstration can be repeatable without claiming simulated sensor values are live. Physiological estimate not a clinical measurement; validation requires diverse wearers and reference measurements. Do not claim medical efficacy or deploy untested safety-critical alerts. For new code prefer OpenTelemetry rather than legacy X-Ray SDK.

### 3.4 Dhuaan — Jhadu uthao Parth — Runner-up

[Code](https://github.com/VividhDesign/dhuaan) · [Published app](https://main.d300fn6sn0z3go.amplifyapp.com) · [Award](https://www.wemakedevs.org/aws/env/projects). A+B.

**Problem:** smoke transport from farm fires may affect areas far from the source. Repo describes up-to-36-hour smoke forecast and Hindi/English notifications using NASA fire data and winds. EventBridge Scheduler → Step Functions → Lambda data fetch/model (NumPy) → S3 output/raw archive; API Gateway and Amplify frontend; Amazon Location maps/search; Telegram and SNS notifications; DynamoDB subscriber state and SSM parameters.

**Contribution:** temporal/geospatial prediction and actionable alert instead of a live AQI chart. Need hindcast against observed events, forecast calibration, missing-data handling and uncertainties. Weather-driven transport approximation does not prove personal exposure accuracy. Do not repeat unsupported forecast skill claims. Demo video URL not verified.

### 3.5 Teesri Shikayat — Aryan Gorde — Runner-up

[Code](https://github.com/aryangorde6/teesri-shikayat) · [Published app](https://eirioqqhvtvve3aw5xhpje2wju0jztrl.lambda-url.ap-south-1.on.aws) · [Award](https://www.wemakedevs.org/aws/env/projects). A+B.

**Problem:** a dirty tap-water complaint may not prompt action until multiple residents report it. Project uses a community threshold, nearby notifications, volunteer approval and resident-confirmed closure rather than trusting an official reply alone.

**Reported architecture:** Lambda webhook/console, CloudFront, S3, DynamoDB geohash queries, Step Functions with task tokens, Cedar checks and consent, Polly Hindi audio, SES ward contact. Workflow uses three-neighbour threshold, 250m ring, volunteer approval, ward response and resident quorum; simulated faster timers for demonstration. Repository describes deletion of voice notes/raw transcripts after 30 days. Need to verify actual cleanup and consent state.

**Contribution:** policy, durable workflows, multilingual accessibility and human confirmation are central. Risk: false reports, demographic bias from participation, leakage of household locations, unreliable contact data and confusing perceived water quality with laboratory safety. The quorum is a report trigger, not scientific contamination proof. No direct video playback verified.

### 3.6 Quench — REAPER — Runner-up

[Code](https://github.com/kavyan256/quench) · [Published app](https://quench.kavyan.dev) · [Award](https://www.wemakedevs.org/aws/env/projects). A+B.

**Problem:** event refill stations run dry while organisers have incomplete visibility into consumption and dispatch needs. Product connects station updates, organisers and replenishment runners.

**Reported architecture:** local web server + DynamoDB Local; AWS S3/CloudFront, HTTP API/Lambda, SQS consumer/DLQ, Standard Step Functions per dispatch, DynamoDB single-table state. Onboarding, role-specific mobile-friendly pages and QR/share links. Local architecture mirrors cloud domain handlers.

**Contribution:** direct operational value with straightforward asynchronous workflow, no requirement for complicated LLMs. Need demand baseline, stock-out reduction, dispatcher acknowledgement and missed sensor/update behaviour. No measured real-event results established. Inspect tenant/auth boundary for any reuse of architectural pattern. Demo URL not verified.

### 3.7 ClearSky — Atherion — Runner-up

[Code](https://github.com/sanskarjoshiii/clearsky) · [Published app](https://clearsky.akkki.tech) · [Award](https://www.wemakedevs.org/aws/env/projects). A+B.

**Problem:** agricultural residue can have economic value, but farmers and collectors may struggle to coordinate logistics and offers before burning becomes the easiest option.

**Reported architecture:** WhatsApp webhook via API Gateway/Lambda with signature verification/deduplication; SQS/DLQ; processor uses Transcribe Hindi, Strands agent or rules bot, matching tools and DynamoDB; Polly Hindi and S3 audio; EventBridge schedules for offers, scoring and reminders. Simulated seasonal clock compresses time in demo. CloudWatch alarms and SNS alerts documented.

**Contribution:** meet users through familiar messaging and attach agent to actual matching workflow. Deterministic fallback reduces model access risk. Evaluate matching quality, geographical/transport feasibility, actual uptake, language and offer expiry. WhatsApp account approval, messaging limits, consent and API cost are external dependencies; no guaranteed emissions reduction or real farmer adoption. Video URL not established.

## 4. Broader competitive landscape

[Tour overview](https://www.wemakedevs.org/aws) establishes First Commit and Environmental Hacks as completed earlier events; Winter Hacks is the next event in the approved plan. No further completed same-tour award set was verified. [WeMakeDevs hackathon archive](https://www.wemakedevs.org/hackathons) is a broader discovery source. [Cloud Native Hackathon projects](https://www.wemakedevs.org/hackathons/cnh/projects) provides adjacent organiser commentary about deep sponsor integration and measurable improvements; it is a different competition, not evidence of an AWS judging rubric. Its public examples include reducing repeated Elasticsearch calls and finding security issues. Use only as directional context.

The [First Commit all-project directory](https://www.wemakedevs.org/aws/first-commit/projects/all) and [all blogs](https://www.wemakedevs.org/aws/first-commit/projects/all-blogs) provide broader material. The blog catalogue includes BuildEx (Socratic AI IDE on Bedrock/Cognito/serverless) and Shippyfy (AI co-shopping consensus engine). These are visible titles, not verified non-winner status or audited implementations; neither is used to infer why entrants lost. Environmental [all projects](https://www.wemakedevs.org/aws/env/projects/all) is a catalogue path to check in the next research stage. The organiser's [cloud planning guide](https://www.wemakedevs.org/blogs/how-to-plan-a-cloud-project), [serverless live-data guide](https://www.wemakedevs.org/blogs/how-to-build-a-live-data-project-on-the-aws-serverless-stack) and [real-data open-source guide](https://www.wemakedevs.org/blogs/how-to-build-a-real-data-ai-project-on-the-aws-open-source-stack) are relevant training resources.

No exhaustive audit of all 1,180 First Commit submissions or complete Environmental catalogue was performed. No evidence-backed non-winner causal analysis or private judging feedback found. A serious novelty review should search products and research beyond hackathon winners; do not limit future candidate space to these domains.

## 5. Comparative engineering matrix

Legend: documented = author reports in accessible repository; unknown = insufficient evidence; award is independently confirmed by official leaderboard. No numeric product quality scores assigned because execution has not been reproduced.

| Project | Primary intelligence | AWS integration evidenced in docs | Distinctive user journey | Reliability / evaluation artifact | Key uncertainty |
|---|---|---|---|---|---|
| Suraksha | Agent + consent/escalation | Amplify, Lambda, DynamoDB, Bedrock, Step Functions, Cedar | Parent/family/helper | Tests and build story | Medical/device validation |
| Beacon | Model proposes, code gates | Bedrock, Lambda console, cloud evidence | Incident → approve → verify | Safety docs, CI, local mode | Real incident coverage and speech consent |
| CampusEvac | Collaborative simulation | Published Amplify hostname | Evacuee/warden | Unknown | Repo unavailable |
| Magpie | Formula engine + deterministic matcher | Exact service stack unverified | Edit model → reconcile → review | Synthetic labelled batch | Live AI adjudication unrun in stated status |
| FreshTrace | Sensor / shelf-life model | IoT Core, SQS, S3 | Sensor → trends → action | Replay script | Calibration and food safety |
| Expressive Captions | Media pipeline + tool edits | Bedrock, Transcribe, Lambda URL | Caption → edit → export | Audit logs, shared schema | Auth and job durability |
| Factcade | Unknown | Published Amplify hostname | Factory copilot title | Unknown | Repo unavailable |
| JunkSnap | CV verification + geospatial | EKS/ECR, S3/KMS, SQS, Cognito | Capture → verify → map → action | Model docs/contracts | Accuracy, privacy, operating cost |
| Vayu | Environmental data + explanation | CloudFront, Lambda, DynamoDB, Bedrock, Polly | Place → evidence → action | Claims/cost/safety docs | Sensor and purifier validation |
| WristHeat | Physiological algorithms | Lambda, DynamoDB, Step Functions, SNS, Bedrock | Wearer risk → escalation | Golden tests, simulator | Clinical validation |
| Dhuaan | Transport forecast | EventBridge, Step Functions, Lambda, S3 | Forecast → local alert | Architecture | Forecast skill |
| Teesri Shikayat | Quorum + policy | Lambda, DynamoDB, Step Functions, Cedar | Report → warn → confirm | Workflow rules | Water-safety validity |
| Quench | Resource and dispatch workflow | SQS, Lambda, Step Functions, DynamoDB | Station → dispatch → refill | Local/cloud mapping | Actual outcome |
| ClearSky | Matching + language agent | API Gateway, SQS, Lambda, Strands, Transcribe, Polly | Voice → offer → match | Rules fallback, clock demo | API access, adoption |

### 5.1 Strong patterns (inferences, not official winning causes)

- A specific user decision or operation is often the central unit: approve remediation, reconcile exception, verify recovery, dispatch resource, act on forecast.
- AI is frequently embedded inside domain algorithms, policies, data flow or human decisions. Not every strong project requires an LLM.
- Managed events and durable workflows appear often; use them to make failure recovery and waiting meaningful, not to inflate service count.
- Repositories with explicit contracts, reproducibility, as-built state, evaluation and safety docs provide easier technical defence.
- Live/cloud links, labelled local paths and simulated clocks can reduce demonstration friction, but none substitutes for actual end-to-end operation.
- Hardware can make a demo memorable but brings calibration, supply and integration risk. Prefer software-only if it solves the same problem better.
- UI quality means usable workflow, not gradients alone. CampusEvac demonstrates interaction as the contribution; Magpie documents editable state and consistency.

### 5.2 Counterexamples and adversarial caution

A winning repository can contain incomplete live model integration, weak access controls, later changes, unverified claims or ambiguous prize labels. Therefore use official award status only as an observation of selection, not a quality certificate. Do not copy code or assume a licensed repository may be submitted as original work. No proof exists that using a particular AWS service, AI model, or number of services improves selection odds. Small sample, selection bias and changing event rules prevent causal conclusions.

## 6. Translating lessons to Winter Hacks judging

| Criterion | Proposed evidence for our future project |
|---|---|
| J1 Idea/impact | User/problem evidence, before-after workflow, competitor gaps and measurable outcome |
| J2 AWS | Diagram with each service responsibility, actual invocation/log and cost, OSS functional dependency if local |
| J3 Design/usability | One coherent core interaction, keyboard/mobile support, persistent state, empty/error/retry states |
| J4 Execution | Live vertical slice, deterministic tests, integration smoke, labelled evaluation, failure case and rollback |
| J5 Demo | One narrative under 180 sec; real output, AWS execution and comparison evidence |

For engineering defence, each member should be able to explain their own implementation, one trade-off rejected, failure reproduced and fixed, security boundary, cost model, evaluation caveat and a concrete next improvement. Keep truthful commits and AI disclosure. These are proposed readiness criteria, not Amazon's recruitment criteria.

## 7. Source register and limitations

Primary official links: [First Commit leaderboard](https://www.wemakedevs.org/aws/first-commit/projects), [Environmental leaderboard](https://www.wemakedevs.org/aws/env/projects), [First Commit recap](https://www.wemakedevs.org/blogs/first-commit-hackathon-recap-and-whats-next), [AWS Builder Center mirrored recap](https://builder.aws.com/content/3G032f5pc3jkHYJgScu58vxrXsn), [tour](https://www.wemakedevs.org/aws), [Winter rules](https://www.wemakedevs.org/aws/winter/rules). Individual repositories and sourced demo/deployment addresses are linked in their profiles. Only public documentation read; no videos watched, live endpoints exercised, private judge feedback retrieved or source revisions pinned. CampusEvac and Factcade were inaccessible. Factcade detailed architecture and Magpie exact AWS integration are unresolved. More extensive non-winning sample review, actual demo viewing and historical commit verification would be worthwhile before relying on comparisons for a final candidate. This report does not select an idea.
