# Nova Verify

**A minute today. One less worry tomorrow.**

Nova Verify is a mobile-first prototype for Part D of Nova Benefits’ Renewal Rush 45K assignment. Employees re-verify the details their HR team already has before the 1 April 2027 group health insurance renewal. The demo contains exactly 100 synthetic employee records from fictional Client A across Engineering, Finance, Operations, and Sales.

## Why it exists

Nova manages renewals for 25 corporate clients covering 45,000 employees and dependents. The assignment estimates that 15% of incoming records contain errors such as incorrect dates of birth, misspelled names, duplicate members, or missing dependents. A personalized invitation sends employees directly to their existing records. They can confirm them as-is or correct them before HR submits the renewal spreadsheet.

## Try the demo

Requires Node.js 22 or later and npm. No API keys or services are needed.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Select **Verify my details** and enter a synthetic employee ID such as `NV-079`, or choose a sample profile. The ID and department are read-only in the profile. The landing page also links to the HR dashboard.

| Profile | What to try |
| --- | --- |
| `/verify/NV-079` | Change the prefilled birth date from `1988-08-12` to `1988-08-21`. Add a child named Demo Dependent 079-2 with birth date `2016-03-04`. Review the changes and confirm the submission. |
| `/verify/NV-080` | Continue through the prefilled details without editing, then confirm. |
| `/verify/NV-081` | Try to continue with the missing dependent birth date. Edit the date to `1985-06-14`, or explicitly request removal to exercise HR review. |
| `/verify/NV-082` | Fix the misspelled name to Demo Employee 082. |

The employee journey has five screens. The invitation gives the renewal date, the proposed Client A verification deadline of 15 March 2027, and company and department progress. Next, employees review their personal details, review their dependents, then compare any changes against the original and confirm. The success page shows updated aggregate progress and offers a generic reminder that contains no personal data.

Open `/hr` in the same browser. The starting counts are 78 verified (64 unchanged and 14 with corrections) and 22 pending. After the NV-079 correction, look for 79 verified, 15 with corrections, and 21 pending. Search for NV-079 to compare the original and latest details. Download **Export verified records** and look for the corrected date and added member row. **Reset demo data** restores the original scenario after confirmation.

## HR dashboard and CSV

HR can view eight operational metrics, compare department completion, search and filter the employee list, and review original information, the latest submission, and field-level differences. Dependent additions and requested removals are flagged for eligibility review. The proposed member count includes each employee and all currently proposed dependents.

**Export verified records** generates the verified subset for HR review. **Export full renewal file** becomes available once every employee has verified and the records pass validation. Neither export grants coverage. Both use a proposed demonstration schema that Nova can adapt to insurer requirements.

```text
client_id,employee_id,member_id,full_name,date_of_birth,relationship,department,verification_status,verified_at,hr_review,requested_removal_ids
```

Each employee has one row with relationship `Employee`, followed by one row per proposed dependent. Dates use `YYYY-MM-DD` and verification timestamps use UTC ISO 8601. Added members are flagged `ADDITION_REVIEW`. A requested removal is excluded from the proposed membership rows and referenced by member ID on the employee row with `REMOVAL_REQUESTED`. HR can see the full original record in the dashboard. The exporter validates member IDs, quotes and escapes cells, and prefixes formula-like values to protect spreadsheet users.

## Architecture

Next.js App Router serves the pages. React Context exposes a shared browser store backed by the versioned `nova-verify:v1` LocalStorage key. TypeScript defines the records, Zod checks submissions and exportable data, Tailwind CSS and component styles implement the layout, and Lucide supplies icons. CSV generation runs in the browser.

| Directory | Contents |
| --- | --- |
| `app/` | App Router pages, layout, and styles |
| `components/` | Employee verification, HR dashboard, and shared UI |
| `context/` | Seed initialization, storage, and state updates |
| `lib/` | Synthetic data, validation, verification, metrics, and CSV |
| `types/` | Employee, dependent, status, and change models |
| `tests/` | Unit tests and Playwright browser flows |

An **employee** has a stable ID, a client and department, member details, a verification status and timestamp, an immutable original snapshot, and change records. A **dependent** has its own stable member ID, employee ID, full name, relationship, and birth date. A **change record** holds the entity, field, previous and updated values, type, and timestamp. Each verification updates the existing employee record. The change list compares the latest submission with the original HR snapshot.

## Tests

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts the production build locally. To use an existing Chromium installation, run `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e`.

## Privacy, limits, and production roadmap

The demo uses fictional data. Do not enter real employee or dependent details. It collects no medical history or government identifiers and uses no tracking. Employees see aggregate completion percentages. The HR and employee links are demo navigation. Verification confirms the submitted information. Coverage and dependent eligibility remain subject to HR and insurer approval.

LocalStorage persists data in the current browser and origin. It offers no multi-device synchronization or production security. The demo records the most recent verification against the original snapshot. A production rollout would need authenticated employee-specific links, server-side authorization for employees and HR, encrypted storage, audit logging, retention controls, and an insurer-approved schema and eligibility review process.

## Impact hypothesis and pilot

Assume a **15%** baseline error rate, **80%** verification coverage, and that employee verification prevents **50%** of the errors in verified records.

**15% × (1 − 0.80 × 0.50) = 9%** estimated post-intervention error rate, a **six-percentage-point absolute reduction** and a **40% relative reduction**. These are assumptions. No experimental results or specific e-card savings are claimed. Keep the estimate out of the finalized Part A capacity model because the effect may overlap with the existing HR validation template.

Pilot the verification flow with a treatment group and a comparable control group using the current HR process. Balance groups by client or team size, historical error rate, and renewal timing. Apply the same Nova validation process to both. The primary outcome is the **erroneous-record rate in the final incoming dataset**. Also track verification completion within 24 hours, overall completion, median completion time, employees who submit corrections, missing dependents identified, and Nova revalidation attempts.

## Assignment requirements

| Requirement | Demo implementation |
| --- | --- |
| Something employees would open | A short personalized invitation, prefilled details, and a clear review flow |
| Positive peer motivation | Live company and department completion percentages, plus a generic colleague reminder |
| Corrected file for HR | Validated, browser-generated one-row-per-member CSV with review flags |
| Mobile usability | Responsive screens, touch-sized actions, compact dependent cards, and a mobile HR record layout |
| Synthetic data only | 100 unmistakably fictional employee profiles with fictional dependents |

## Publish to GitHub and Vercel

From the prepared repository with its existing GitHub `origin`, stage and commit your files, then push the current commit to `main`:

```sh
git add .
git commit -m "Build Nova Verify prototype"
git push -u origin HEAD:main
```

In Vercel, import the GitHub repository, select the **Next.js** framework preset, use the repository root, and deploy from `main`. No environment variables are required. For a CLI deployment from the repository root:

```sh
npx vercel login
npx vercel link
npx vercel --prod
```
