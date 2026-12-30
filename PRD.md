# Developer Café — Product Requirements Document

> **Find it. Install it. Learn it.**  
> A trusted starting point for developer tool discovery, setup, learning, and verification.

| Field | Details |
| --- | --- |
| Product | Developer Café |
| Product owner | Rahi Shah |
| Version | 1.0 |
| Date | December 29, 2026 |
| Status | Working MVP; requirements and validation plan |
| Origin | UIC CS 341 Ruby Café CLI project |
| Project type | Independent product and software portfolio project |

## 1. Executive summary

Developer Café is a web platform that helps beginner developers discover unfamiliar tools, find setup and learning resources, and track progress through an organized workflow. It originated as Ruby Café, a command-line catalog of four tools, and evolved into a language-neutral web application with a catalog, OS-specific guides, learning paths, saved checklists, and owner-controlled expansion.

The MVP reduces fragmentation rather than replacing tool creators' documentation. It also explores responsible AI-assisted content generation when an owner approves a new tool request.

## 2. Problem statement

A learner who wants to install a programming language or build a new development environment often:

- Visits multiple websites to find downloads, documentation, and tutorials.
- Encounters instructions that vary by operating system or are difficult to follow.
- Does not know how to check whether installation was successful.
- Loses track of the tools and setup steps needed for a course or project.
- Cannot find a missing tool in a static list of resources.

**Core job to be done:** When I need to start using a new developer tool, help me find the right resources, follow the setup steps for my environment, and confirm I am ready to build without unnecessary searching.

These pain points motivated the original project. Their prevalence and severity have not yet been measured through formal user research.

## 3. Product vision and objectives

### Vision

Make starting with developer tools as approachable as choosing something from a café menu: discover, select, prepare, and learn at your own pace.

### Goals

1. Centralize useful installation, learning, and verification resources.
2. Make setup guidance accessible to beginners across Windows, macOS, and Linux.
3. Help learners organize multiple tools and self-track their progress.
4. Expand the catalog based on real user requests while preserving owner control.
5. Use AI to reduce content-authoring effort without treating generated instructions as automatically trustworthy.

### Non-goals

- Automatically installing software or executing commands on the user's machine.
- Replacing official documentation, formal courses, or full coding tutorials.
- Offering a general-purpose AI coding assistant.
- Selling software, managing paid subscriptions, or hosting development environments.
- Allowing unrestricted automatic publication of user requests.
- Claiming verified content accuracy or production-grade security without a documented review process.

## 4. Target users

| Segment | Need | Example task |
| --- | --- | --- |
| CS students and first-time programmers | A clear, consistent starting point | Install Python before the first lab. |
| Self-taught learners | A structured path through unfamiliar tools | Learn Git and set up an editor. |
| Hackathon participants | Quickly assemble a usable setup | Prepare a laptop before an event. |
| Developers moving to a new machine or stack | Keep setup tasks organized | Reinstall and verify a collection of tools. |
| Site owner | Maintain a relevant, useful catalog | Review a request for a missing language. |

Primary audience: students and beginner developers. These are initial product hypotheses, not validated user personas.

## 5. User journeys

### Journey A — Discover and set up a tool

1. User opens the catalog.
2. User searches by name or browses a category.
3. User opens a tool guide.
4. User chooses the relevant OS instructions.
5. User opens the official download/documentation and follows the steps.
6. User runs the verification command independently.
7. User records progress in the Setup Tray.

### Journey B — Follow a learning path

1. User selects a curated learning path.
2. User reviews the suggested tools and their order.
3. User adds relevant tools to the tray.
4. User completes and tracks each item at their own pace.

### Journey C — Request a missing tool

1. User searches for a tool not in the catalog.
2. User is offered a request option and signs in with Google.
3. User submits a tool name and optional note.
4. The system checks for existing or pending entries and records an eligible request.
5. The owner sees the pending request and chooses to approve or decline.
6. If approved, Gemini generates candidate catalog content; the backend validates required fields and saves an accepted entry.
7. The new tool becomes discoverable when publication succeeds. If generation fails, the request must remain recoverable for review.

**Important distinction:** In the current approval workflow, successful generation and validation can directly lead to publication. A dedicated pre-publication preview and factual review is a proposed improvement.

## 6. Functional requirements

Priority: **P0** = essential to the core MVP; **P1** = supporting MVP capability; **P2** = planned enhancement. Status reflects the available source and reported development, not a fresh end-to-end production test.

| ID | Requirement | Priority | Status |
| --- | --- | --- | --- |
| FR-01 | Browse a tool catalog and filter by category. | P0 | Implemented |
| FR-02 | Search by tool name and provide a meaningful missing-tool state. | P0 | Implemented |
| FR-03 | Display tool description, downloads, docs, tutorial, verification command, expected output, and pitfalls. | P0 | Implemented |
| FR-04 | Offer distinct Windows, macOS, and Linux setup guides. | P0 | Implemented |
| FR-05 | Save/remove tools in a Setup Tray and track installed, learned, and verified progress. | P0 | Implemented |
| FR-06 | Present curated learning paths and associated tools. | P1 | Implemented |
| FR-07 | Require verified Google sign-in for submitting requests. | P1 | Implemented |
| FR-08 | Prevent duplicate catalog entries and repeated pending requests. | P1 | Implemented |
| FR-09 | Restrict the request management interface and review actions to the configured owner. | P1 | Implemented |
| FR-10 | Generate structured catalog information with Gemini and validate before saving approved requests. | P1 | Implemented |
| FR-11 | Support approval/decline states and avoid reprocessing reviewed requests. | P1 | Implemented |
| FR-12 | Capture basic visitor, device, and browser activity. | P1 | Implemented |
| FR-13 | Preview, edit, and independently verify generated content before publishing. | P2 | Planned |
| FR-14 | Add link-health monitoring and periodic guide review. | P2 | Planned |
| FR-15 | Validate persistent deployment, privacy controls, and production security. | P2 | Planned |

## 7. User stories and acceptance criteria

### Search and discovery (FR-01–02)

**As a beginner,** I want to find tools by name or category so I can locate resources without browsing unrelated websites.

- A known tool is discoverable through name search and its category.
- A missing search term displays a meaningful empty state.
- A missing tool can flow into the request process.

### Setup guide (FR-03–04)

**As a learner,** I want instructions for my operating system so I can install and verify the tool.

- Each relevant guide displays ordered steps and a verification command.
- Downloads, docs, and tutorials are clearly distinguished.
- Setup guidance does not claim to install the tool automatically.
- The learner can identify the expected verification output.

### Setup Tray and learning paths (FR-05–06)

**As a student,** I want to organize selected tools and record progress so I know what remains.

- Saving and removing a tool updates the tray.
- Installed, learned, and verified states can be changed independently.
- The same saved tool is not duplicated in the same tray.
- A learning path presents an ordered, understandable collection of tools.

### Requests and ownership (FR-07–09, FR-11)

**As a signed-in learner,** I want to request a missing tool so the catalog can become more useful.

- Requests require a verified Google identity.
- The backend checks whether a matching tool or pending request already exists.
- An eligible request is stored with a pending status.
- Unauthenticated requests are rejected, and non-owner accounts cannot access owner review actions.
- The owner can approve or decline pending requests; reviewed requests cannot be processed again.

### AI-assisted expansion (FR-10, FR-13)

**As the owner,** I want help authoring a tool entry so I can expand the catalog efficiently without sacrificing accuracy.

- Generation is triggered only through the authorized approval workflow.
- Output includes required resources, verification details, and all three OS guides.
- Malformed, incomplete, or unsafe URL-format responses are rejected.
- AI failure returns an understandable error and does not publish an incomplete entry.
- **Future release criterion:** the owner can review and edit the candidate, verify official links and commands, then publish explicitly.

### Basic analytics (FR-12)

**As the product owner,** I want to understand how the product is accessed so I can choose where to improve it.

- The system records basic visit activity with an appropriate visitor identifier.
- Repeat visits are distinguished from new visitors according to a documented counting method.
- Device/browser data is treated as directional and subject to privacy review.
- No reporting metric is presented as proof of learning or successful installation.

## 8. Data and product architecture

### Main data entities

| Entity | Purpose |
| --- | --- |
| DeveloperTool | Tool metadata, category, resource links, verification and pitfalls |
| OsSetupGuide | OS-specific installation steps and verification details |
| LearningPath / LearningPathItem | Curated, ordered collections of tools |
| TrayItem | Saved tool and self-reported progress associated with a tray identifier |
| ToolRequest | Requested tool, requester information, status, review timestamp and resulting tool |
| SiteVisitor | Basic visitor, device/browser and visit activity |

### System flow

```mermaid
flowchart TD
    U[Learner] --> W[Django web application]
    W --> D[(Catalog and application database)]
    U --> F[Firebase Google Sign-In]
    F --> W
    O[Authorized owner] --> W
    W -->|Approved request| G[Gemini API]
    G --> V[Backend validation]
    V --> D
```

The latest recorded deployment-branch changes implement Firebase identity verification and Gemini generation directly in the Django application. The initial prototype used SQLite; database configuration and durable production persistence must be verified for the chosen hosting environment.

## 9. Non-functional requirements and safeguards

| Area | Requirement / release criterion |
| --- | --- |
| Usability | Make search, OS selection and tray actions clear on mobile and desktop. |
| Accessibility | Support keyboard navigation, visible focus, meaningful labels, adequate contrast, and readable instructions. Validate before claiming accessibility compliance. |
| Performance | Establish a search/page-load baseline; keep routine browsing responsive and separate AI generation from normal browsing. |
| Security | Verify identity tokens server-side; restrict owner access; protect secrets; disable production debug mode; review allowed hosts, CSRF, cookie security, and request limiting. |
| Reliability | Preserve request state on generation failure and prevent duplicate publication; test failed or concurrent approval attempts. |
| Content quality | Prefer official resources, inspect generated links and commands, reject untrusted instructions, and establish review dates. |
| Privacy | Minimize captured user/visitor data; disclose purposes, retention and deletion practices; do not expose requester identities to public users. |
| Maintainability | Keep seed data, migrations, tests, and setup instructions under version control; review resource changes. |

These are requirements for ongoing validation, not claims that every safeguard has already passed an audit.

## 10. Success metrics and validation plan

No formal user research, baseline performance data, or verified adoption metrics are available for this PRD. The following are **proposed initial pilot targets**, not observed results.

| Metric | Measurement | Proposed target |
| --- | --- | --- |
| Resource-finding success | Users who locate the intended resource / users attempting the task | ≥ 80% in a moderated pilot |
| Time to locate resources | Median time from task start to finding the correct setup guide | ≤ 60 seconds |
| Setup task success | Participants who independently run the expected verification command / participants attempting setup | ≥ 75% |
| Guide helpfulness | Post-task rating on a 1–5 scale | Average ≥ 4/5 |
| Catalog request handling | Eligible requests resolved / eligible requests received | Track baseline before setting a target |
| Generated entry accuracy | Reviewed entries whose official links and instructions pass manual checks / entries reviewed | 100% pass before publication target |
| Visitor engagement | Aggregate unique visits, repeat visits and relevant flow events | Establish baseline |

### Pilot plan

- Recruit an initial group of 5–10 students or beginner developers.
- Give them representative tool-search, setup, and verification tasks.
- Observe friction, completion, time, and errors; ask short follow-up questions.
- Compare results with a baseline where users locate installation resources without Developer Café.
- Prioritize fixes based on frequency and severity, then repeat the pilot.

The existing self-reported tray flags do not prove successful installation. Use direct observation or a user-shared verification outcome for the pilot's task-success metric.

## 11. Risks, assumptions, and dependencies

| Risk / assumption | Mitigation |
| --- | --- |
| AI produces inaccurate or unofficial links and commands. | Introduce human review, domain/source checks, and OS-specific testing before publication. URL syntax validation alone is insufficient. |
| Gemini has quota limits, outages or model changes. | Handle errors, preserve request state, and add a manual content-entry fallback. |
| Users may search ambiguous or unsupported tool names. | Normalize names, block duplicates and offer clear decline/review states. |
| Owner becomes a catalog expansion bottleneck. | Prioritize high-demand requests; consider scoped reviewer roles only after validation. |
| Hosting or database configuration loses persistent data. | Use verified durable storage, migrations, backups and recovery tests. |
| Setup guidance ages as operating systems and tools change. | Review popular entries regularly and report broken links. |
| Requester and visitor details create privacy obligations. | Minimize data, restrict access, and define retention and deletion policies. |

Dependencies: Firebase/Google authentication, Gemini API availability, external official documentation, browser support and a configured database/hosting environment.

## 12. Roadmap

| Phase | Scope | State |
| --- | --- | --- |
| 1 — Concept validation | Ruby CLI catalog; four original developer tools | Completed prototype |
| 2 — Web MVP | Search, filters, tool guides, 12-tool initial seed, four learning paths, tray | Implemented |
| 3 — Feedback-driven expansion | Google sign-in, request queue, owner decisions, AI-assisted generation | Implemented; retest on deployed branch |
| 4 — Quality and deployment | Human content preview, link checks, production hardening, durable storage | Planned |
| 5 — User validation and iteration | Student pilot, analytics baseline, accessibility and usability refinements | Planned |

## 13. Release readiness checklist

- [ ] Confirm the active GitHub branch and hosting configuration.
- [ ] Run migrations, seed catalog and automated tests in a clean environment.
- [ ] Test searching, filtering, guide selection, tray updates and learning paths.
- [ ] Test authenticated requests, duplicate handling, unauthorized access, approval, decline and AI failures.
- [ ] Review actual generated content against official resources before making it publicly available.
- [ ] Test desktop/mobile accessibility and verify production security settings.
- [ ] Document consent, analytics purpose, retention and deletion.
- [ ] Confirm database backup/persistence and roll out the pilot.

## 14. Open questions

- Which tool categories and learning paths provide the most value to UIC students and other beginner developers?
- How often should guides and official links be re-reviewed?
- Should Setup Tray progress remain anonymous/browser-based or support authenticated cross-device persistence?
- What content-review workflow best balances accuracy and owner workload?
- What hosting and database setup will offer a reliable, affordable experience?

## 15. Product ownership

Rahi Shah — Product concept, requirements, MVP development, and iteration.

This document reflects the original Developer Café concept and the later working MVP. Priorities, pilot targets, and release criteria are proposed product decisions for future validation.
