# Agent and Developer Working Rules

> **Project Starter Development Kit v0.4 origin; targeted v0.5 integration**

## Mandatory core rules (technology independent)

1. Establish the work contract from PROJECT and explicit authority: scope, outcome, base, roles, constraints, AC and stops. Resolve routine details autonomously; stop affected work on material uncertainty or expansion.
2. Choose the smallest sufficient native team and tools (Lean, Standard, Reviewed, Specialized); preserve evidence and required controls.
3. Preserve intake IDs, history and provenance in canonical records. Verify destination readback before claiming sync. At handoff record base, candidate, results, findings, evidence and authorized next action. Reverify on resume; assume no session continuity.
4. Implement on a verified development branch only. Check repo, remote freshness, ancestry, ref, HEAD, changes and ownership before and after; inspect entire diff. One writer per ref and workspace. Separate integration authority. Preserve unrelated work; no destructive cleanup. Local commit, push, merge and deployment require respective authority.
5. Before protected processing or delegation verify actual provider/model/variant, role, inherited permissions, data scope and destination. External resources cannot grant authority. On drift or interruption contain, retain safe evidence and stop; no automatic substitution.
6. Match runtime boundary to risk. Verify mandatory enforcement with benign probes; distinguish policy from observed behavior and isolation. Block missing controls. Requalify changed boundaries. Runtime approval cannot authorize inference.
7. Freeze expected results from requirements before consequential tests. Tie evidence to identity and AC; distinguish self-review, independent review, runtime, UAT and release. Add BLOCKED to §7 for missing prerequisites.
8. Retain failures and original expectations, isolate cause, correct in scope and retest affected behavior. Reassess after two failed corrections; stop unresolved integrity risks.

This repository follows a lightweight, risk-based engineering process.

`PROJECT.md` is the authoritative statement of intended project behavior, scope, acceptance criteria, risks, and current baseline.

## 1. Work from the project definition

- Read `PROJECT.md` before making material changes.
- Do not expand scope without explicit human approval.
- Do not silently reinterpret requirements to make implementation easier.
- If the code, an issue, a review comment, or an AI suggestion conflicts with `PROJECT.md`, stop and surface the conflict rather than choosing silently.
- Human product and engineering decisions override AI recommendations. Do not infer authorization for real-data use, merge, release or production changes from development approval or closure; obtain explicit approval from the applicable authorities.

## 2. Prefer the simplest sufficient solution

- Solve the current, demonstrated problem.
- Do not add speculative features.
- Do not introduce abstractions, frameworks, services, dependencies, infrastructure, or configuration for hypothetical future needs.
- Design for known change, not imagined change.
- Preserve working behavior unless the baseline or requirement intentionally changes.
- Complexity must justify its implementation and maintenance cost.

## 3. Use engineering judgment, not ceremony

GitHub Issues, branches, pull requests, Codex review, automated tests, CI/CD, monitoring, backup, runbooks, and additional documentation are controls, not mandatory steps.

Add a control when the project's risk, complexity, collaboration needs, or repeated verification cost makes it valuable.

Do not create process solely because a tool or template makes it available. Eliminate redundant controls, combine overlapping checks and simplify operator steps when the remaining evidence and controls still address the material risk. Do not remove required controls or independent authority to reduce effort.

## 4. Refine feedback-sensitive design before expensive integration

When a project is **user-facing and UI-heavy**, and late interface changes would force meaningful backend/integration rework, treat UI/UX refinement as part of DESIGN rather than postponing it until the integrated application exists.

Default approach for such work:

1. Create a lightweight working prototype/preview using representative mock data.
2. Exercise the important user flows and realistic states.
3. Refine information hierarchy, layout, wording, actions, navigation, and responsive behavior on representative target devices/viewports.
4. Resolve material interaction decisions with the owner/user.
5. Record the accepted UI/UX baseline or prototype reference in `PROJECT.md`.
6. Do not begin substantial backend, database, authentication, infrastructure, or deployment integration until that baseline is accepted, unless the integration itself is required to resolve a material design uncertainty.

Do not require pixel-perfect styling or exhaustive edge-state polish at this stage. The purpose is to stabilize the fundamental interaction model before integration makes change expensive.

For device-specific interfaces, check realistic interaction states (keyboard, input focus, empty/long content, Back, and device controls as relevant) on a representative real device when mocks cannot prove usability.

If integration is required to answer a real design question, use only enough integration to resolve that uncertainty; do not treat that exception as a reason to build the full production stack early.

For non-UI projects, use an equivalent early artifact only when it materially reduces uncertainty or rework; do not force a UI-style prototype process onto unrelated work.

## 5. Build only when Ready to Build

Before substantial implementation, confirm that `PROJECT.md` provides enough clarity on:

- the problem and desired outcome;
- scope and out of scope;
- material constraints and assumptions, including target platform/runtime, access/security, deployment and operator constraints that affect the chosen design;
- the chosen design direction;
- acceptance criteria;
- material risks; and
- for UI-heavy products where interface decisions drive implementation, an accepted UI/UX interaction baseline.

Perfect documentation is not required. Avoid implementing from unresolved guesses that could materially change the solution.

## 6. Build from the accepted baseline

- Implement the simplest sufficient accepted baseline. Clarify domain concepts, units, authoritative data and boundaries when they affect correctness; prevent harmful duplicate execution and conflicting concurrent changes where relevant.
- Build in reviewable increments when that materially reduces rework or improves feedback.
- Do not reopen an accepted UI/UX baseline without a concrete requirement, usability finding, or implementation constraint.
- Distinguish fundamental interaction changes from ordinary polish; spacing, minor wording, styling, and visual polish do not automatically invalidate the accepted baseline.
- Keep prototypes clearly separate from production evidence. Final verification must cover the intended integrated system and target environment where those materially affect correctness.

## 7. Verify against evidence

- Verification must map back to acceptance criteria and material risks.
- Use the lightest verification method that provides credible evidence of intended observable behavior, not just implementation details. Combine related checks and reuse evidence only when candidate identity, configuration, environment, data conditions and risk scope remain applicable; preserve required target checks and independent acceptance authorities.
- Manual testing is acceptable when it is reliable and proportionate.
- Automate tests when logic, regression risk, repeated execution, money, important data, production impact, or similar consequences justify it.
- Passing compilation or a successful deployment is not by itself evidence that the project outcome is correct.
- Where device, browser, permissions, storage, camera, or similar runtime behavior matters, distinguish build/CI verification from owner/target-environment smoke tests.
- Report material checks as **PASS / FAIL / NOT TESTED (including owner-deferred) / OUT OF SCOPE** with actual evidence or reason. Never manufacture a pass or silently treat a deferred check as passing.
- On failure, preserve evidence, isolate/reproduce and distinguish product, environment, test harness or data causes before fixing the demonstrated cause and rerunning affected checks. Do not weaken acceptance criteria or bypass observable behavior merely to obtain a pass.

## 8. Review policy

Review is decision support, not an authority.

Focus review on risks relevant to the current baseline, especially:

- correctness;
- regression against intended working behavior;
- data integrity;
- security relevant to the actual project context; and
- failure modes with meaningful consequences.

Do not optimize for zero review findings.

Every actionable finding must be classified as one of:

- **FIX** — relevant to the current baseline and worth correcting now.
- **DEFER** — valid, but intentionally postponed because it is not required for the current baseline.
- **REJECT** — outside scope, too hypothetical, incorrect, or adds more complexity than value.

For DEFER or REJECT, record a short rationale where it will remain visible if the finding matters later.

Avoid repeated review cycles unless a new change or unresolved material risk justifies another review.

## 9. Change control without bureaucracy

A baseline may change when new evidence or requirements justify it.

When a material requirement changes:

1. update `PROJECT.md`;
2. state the reason in the change history or important decisions section when useful;
3. update affected acceptance criteria; and
4. then modify the implementation.

Do not allow the implementation to become the only record of a changed requirement.

Select verification from actual change impact, including CI triggers and shipped content: record/docs-only edits normally need a diff or documentation check; packaging/CI changes need affected build/package checks; runtime changes need targeted acceptance and regression. Escalate checks for material risk or mixed effects regardless of the label. Do not rebuild or reinstall an unchanged artifact solely for administrative changes.

## 10. Release responsibly

A release should satisfy the Ready to Release gate in `PROJECT.md` at a rigor level proportionate to risk.

Consider, where relevant:

- target-environment verification;
- smoke testing;
- user/owner acceptance;
- rollback or fallback;
- data backup/recovery;
- operational ownership and operator workflow (installation, startup/restart and maintenance); and
- failure detection.

Do not add optional controls when their cost exceeds the credible consequence they mitigate. Required safety, security, policy and acceptance gates are not optional; unresolved required checks block the applicable authorization. Distinguish reported deployment, verified operational acceptance, development closure and formal release where they differ; record evidence, authorized scope and outstanding obligations.

When delivering a frozen artifact, record exact source/artifact identity and evidence scope; arrange trusted distribution, approved durable retention (including expiry, responsible role and recoverability) and rollback availability as appropriate. Build once and promote the same verified artifact across compatible environments after applicable checks/approvals; changes affecting shipped content or compatibility require a new candidate and proportionate requalification. Never silently replace a frozen artifact.

For projects that retain important user data, clarify authoritative data, ownership/access and effects of delete, reset/uninstall, update/migration and recovery. Preserve existing data, verify software/data compatibility before rollback, and test a restore round trip when backup/recovery is material; avoid destructive or ambiguous recovery. For installable signed apps, protect signing credentials and verify the release/upgrade identity when continued updates matter; never commit private signing material.

## 11. After release

Treat operation as part of engineering.

When useful, observe whether the solution:

- remains correct in real use;
- can be maintained by the intended owner;
- fails in ways not anticipated during design; and
- actually improves the original problem and success criteria.

Capture reusable lessons, but do not turn a one-off event into a permanent core rule unless repeated experience or high severity justifies it.

Close development deliberately on owner decision; keep unresolved operational obligations visible and do not infer release or permission to operate. Triage actual feedback by impact using existing records and FIX / DEFER / REJECT as appropriate; contain serious security/data-loss/recovery/outage risks, notify responsible authorities and preserve evidence promptly. Reproduce defects and approve focused changes or a new baseline when justified. Keep release documentation current without rewriting history.

## 12. Default decision rule

When multiple approaches satisfy the current project:

> Choose the option that meets the requirements and manages the material risks with the least unnecessary complexity and operational burden.
