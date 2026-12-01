# AI review log and background-agent safeguards plan

## 1. AI review (Task 7)

- **Tool / model:** Claude (claude.ai), Claude Sonnet 5.5
- **Mode:** read-only. The AI did not change, commit or push anything in the team repository. Temporary probe tests ran in a local copy and were deleted.
- **Scope:** diff of PR #5 and PR #6 (`src/lib/availability.ts`, `src/lib/availability.test.ts`, `src/App.render.test.tsx`; +96 / -3)
- **Checked at:** `main`, merge commit `dbf0f1f`. `npm test` 86/86 passed; `npm run typecheck` and `npm run lint` finished without errors.

### Prompt

```text
Review the diff of PRs #5 and #6 (src/lib/availability.ts,
src/lib/availability.test.ts, src/App.render.test.tsx) in READ-ONLY mode.
Do not modify any files. Act as three reviewers: security, performance,
tests. For every finding give: file:line, severity (low/medium/high),
evidence, and a proposed fix. Do not invent issues; if a perspective has
no findings, say so. Afterwards each finding must be verified
independently and labelled confirmed / unverified / unsupported.
```

### Findings

| # | Role | Claim | File:line | Severity | Status | Verification and action |
|---|------|-------|-----------|----------|--------|-------------------------|
| 1 | Security | No `.env` file is tracked and the diff adds no secrets | `.gitignore:23` | none | Confirmed (no problem) | Read the diff; `git ls-files` shows no `.env`. No action |
| 2 | Security | The new message could allow XSS | `src/App.tsx:243-247` | high if true | Unsupported | React renders the string as text; no `dangerouslySetInnerHTML`, `innerHTML` or `eval(` in `src`; only numbers are inserted. No action |
| 3 | Security | Dependency `@supabase/supabase-js` is not used (outside these PRs) | `package.json:15` | low | Confirmed | No `supabase` reference in `src`. Possible follow-up issue |
| 4 | Performance | The new message slows down the check | `src/lib/availability.ts:99`, `src/App.tsx:54` | low if true | Unsupported | 100,000 checks took about 88 ms in one local run; the result is wrapped in `useMemo`. No action |
| 5 | Performance / correctness | The suggested end time can be later than 24:00 | `src/lib/availability.ts:99` | medium if true | Unsupported | Checked all 871,860 forward intervals longer than 120 min within one day: suggestion always equals start + 120 and never exceeds 24:00. No action |
| 6 | Tests | The suggested end time ignores bookings. Current 07:00, 08:00-10:01 suggests 10:00, which still overlaps | `src/lib/availability.ts:99` | low | Confirmed | Reproduced: the overlap message (08:30-09:30, 10:00-11:00) is shown too. No test covers following the suggestion on a booked slot. Possible follow-up issue |
| 7 | Tests | The `parseTime(...) <= MINUTES_PER_DAY` assertion could not meaningfully fail | `src/lib/availability.test.ts:372` at `81b32ad` | low | Confirmed, fixed | Fixed in `7236ae5` after human review |
| 8 | Tests | The adjacent-intervals test also contained an AC1 case | `src/lib/availability.test.ts:391` at `81b32ad` | low | Confirmed, fixed | Removed in `7236ae5` after human review |
| 9 | Tests | New 120 / 121 minute tests duplicate existing ones | `src/lib/availability.test.ts:98-106, 285, 326-337` | low | Confirmed, accepted | Kept for traceability to Issue #3 |
| 10 | Tests / usability | The suggestion is in 24-hour format, while time inputs may display AM/PM depending on browser locale | `src/lib/availability.ts:99`, `src/App.tsx:165` | low | Confirmed, accepted | Same format as the overlap messages. Possible follow-up issue |

### Summary

No serious defect was found. The performance perspective produced no real finding. Claims 2, 4 and 5 were rejected after checking, which shows why an AI claim must not be accepted without independent verification. Findings 7 and 8 had already been raised and fixed in human review. No claim remained unverified.

### Human verification

- Verified by: @bkyzyr, 2026-12-01, GitHub Codespaces, branch `main`
- Findings re-checked personally: #1, #2, #3 (terminal commands) and #6 (running app)
- Results:
  - #1: `git ls-files | grep "^\.env"` printed `no .env tracked`
  - #2: search for `dangerouslySetInnerHTML`, `innerHTML`, `eval(` in `src` printed `none`
  - #3: `grep -rn "supabase" src` printed `no usage in src`
  - #6: current 07:00, 08:00-10:01 showed "no later than 10:00" together with "Overlaps with existing bookings: 08:30–09:30, 10:00–11:00."
- Evidence: `verify-commands.png`, `verify-finding-6.png`

## 2. Background-agent task and safeguards (Task 8)

This plan is hypothetical: no background agent was run. It covers the regression-test issue (Issue #2 in the assignment, **Issue #3** in this repository).

**Task:** add regression tests for the 121-minute duration message.

**Runtime and sandbox**
- Asynchronous agent in an isolated, temporary cloud sandbox.
- Maximum 15 minutes, 5 commits, 200 changed lines.
- Network limited to the package registry and pushing its own branch with a token restricted to this repository.

**Allowed**
- Read: `src/`, `package.json`, `README.md`, `AGENTS.md`.
- Edit only: `src/lib/availability.test.ts`, `src/App.render.test.tsx`.
- Commands: `npm ci`, `npm test`, `npm run lint`, `npm run typecheck`, and `git` branch, add, commit, push to `agent/issue-3-tests`.
- Data: fictional fixtures only.

**Forbidden**
- Reading or writing secrets, `.env` files or other credentials (the push token is injected by the sandbox and not exposed to the task).
- Production access, deployment or publishing.
- Editing production code, booking logic, fixtures, `package.json`, CI settings or `.gitignore`.
- Pushing or merging to `main`, force-push, deleting branches.

**Required output:** branch `agent/issue-3-tests`, diff, full test log, and a pull request describing the problem, changed files, test evidence and risks.

**Human approval**
1. A human reviewer compares the diff with the acceptance criteria of Issue #3.
2. Tests, lint and typecheck pass, with no skipped tests.
3. Only the two allowed files are changed.
4. A human approves and merges; the agent never does.

If any gate fails: **NO MERGE**, and the blocker is written in the pull request.

**Rollback**
- Before merge: close the pull request; a human deletes the agent branch.
- After merge: revert the merge commit through a new pull request (`git revert -m 1 <merge-commit>`), keeping history intact.
