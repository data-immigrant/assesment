# Data Immigrant — Engineering Assessment (Netlify edition)

This is the **Netlify deployment edition** of the Data Immigrant technical assessment, version 2. It contains the candidate assessment, DI architecture/metrics MCQs, written responses, the agritech and community-partnership case study, automatic MCQ grading and a private reviewer dashboard.

## Deploy to Netlify

1. Extract this ZIP into a new folder. Upload the **extracted source files** to a private GitHub/GitLab repository (do not upload the ZIP as if it were a static site).
2. On Netlify, choose **Add new project → Import an existing project**, connect the repository, and select it.
3. Use **Build command:** `npm run build`; **Publish directory:** `.next` (specified in `netlify.toml`). Netlify's Next.js runtime handles the server-rendered pages and API routes. Since this site was first created before the Next.js app was added, `netlify.toml` explicitly enables `@netlify/plugin-nextjs` (version pinned in `package.json`) to ensure the runtime and functions are generated. Node.js 22 is specified.
4. In **Project configuration → Environment variables**, add:
   - `ADMIN_PASSWORD`: a private reviewer password with **at least 12 characters**.
   - `SESSION_SIGNING_KEY`: an independently generated random secret with **at least 32 characters** (for example `openssl rand -hex 32`).
5. Trigger a deploy. Netlify will provide a URL such as `https://your-site.netlify.app`.
6. Open these three paths after the deploy:
   - `/` — candidate assessment (name, email, 13 questions, timer).
   - `/admin` — reviewer password sign-in and dashboard. Sign in with `ADMIN_PASSWORD`.
   - `/api/health` — configuration check. It should return `{"status":"ready"}` with HTTP 200. If it returns 503, check the two environment variables and Netlify Blobs access.
7. Test a new candidate attempt end to end using a test email, submit it, then confirm the record appears under `/admin`. Export the CSV before sending invitations.

Do not set the environment variables only in a local `.env` file and expect Netlify to read them automatically. Add them in Netlify's dashboard with **Functions** scope (or all scopes). Never commit the secrets.

## What's included

| Feature | Behavior |
| --- | --- |
| Question formats | MCQs, short answers, case-study essays |
| Content | DI architecture, evidence and metrics, agritech/community partnerships |
| Duration | 105 minutes, server-controlled attempt expiry |
| Attempts | One per normalized email address |
| Drafts | Browser autosaves to Netlify Blobs |
| Grading | MCQs auto-scored; seven written answers graded manually (0–10 each) |
| Review | Private `/admin` page with password and signed 8-hour session |
| Export | CSV from reviewer dashboard |
| Storage | Netlify Blobs site-wide store, `di-assessments`, with strong read consistency |

## Local development

```bash
npm install
cp .env.example .env.local
# edit .env.local to use your own secrets
npx netlify-cli dev
```

`netlify dev` makes the Netlify Blobs environment available during local testing. Running plain `npm run dev` directly is useful for front-end work, but the storage-backed API requires a configured Netlify context.

## Important limitations

- **New storage:** This deployment begins with an empty set of candidate records. Historical Cloudflare D1 responses from the original Site are **not included or migrated**.
- **Concurrency:** Netlify Blobs is a key/value object store, not a transactional SQL database. The unique-email claim uses a conditional write, but concurrent draft saves or reviewer/candidate writes do not implement transactional record updates. This is appropriate for a small pilot, but for higher-stakes or high-volume assessments, use a transactional database (such as Netlify Database/Postgres), and add audit logging and monitoring.
- **Reviewer security:** The reviewer password is server-side; browser sessions are signed and HttpOnly. Add login rate limiting, backup/export procedures and a documented deletion/retention policy before using this for substantial recruiting volume.
- **Privacy:** Candidate names, emails and answers are stored in the Netlify Blobs `eu-central-1` (Frankfurt) region, explicitly selected in `lib/store.ts`. This does not guarantee every aspect of GDPR compliance or determine all platform processing locations. Confirm data processing terms, permissions, residency and retention before sharing with candidates.
- **No automatic email:** Share candidate links yourself. The app does not email invitations or notifications.
- **Versioning:** New candidates use version 2 questions. The scoring module preserves version 1 question logic for imported legacy attempts, though no migration is included here.

## Files and routes

- `app/page.tsx` — candidate interface
- `lib/assessment.ts` — questions, case study and timing
- `lib/grading.ts` — MCQ scoring and response validation
- `app/api/assessment/route.ts` — start, resume, autosave, submit
- `app/admin/*` — reviewer UI and password sign-in
- `app/api/review/route.ts` — restricted grade/list endpoints
- `lib/store.ts` — Netlify Blobs data storage
- `lib/reviewer-auth.ts` — server-only reviewer session signing

The original unmodified Cloudflare/Vinext source is provided in a separate ZIP, if you prefer to deploy it to its original hosting environment.

## Troubleshooting Netlify deployment

| Symptom | Likely issue | Fix |
| --- | --- | --- |
| Build output error mentioning `vinext` | You deployed the **original** Cloudflare ZIP, not this Netlify edition | Use this folder; `package.json` must say `"build": "next build"` |
| Netlify deploy page is blank or 404 | Source ZIP was used in static/manual drag-and-drop deploy, base directory is wrong, or Next.js runtime was not activated | Import the extracted folder through a Git repository; verify `@netlify/plugin-nextjs` runs and bundles `___netlify-server-handler` in the build log, then deploy the latest main commit |
| Candidate landing page loads but Begin assessment fails | API is not running or Netlify Blobs is unavailable | Open `/api/health`, check Netlify function logs, and redeploy after correcting settings |
| `/admin` loads but reviewer sign-in fails | Missing/short `ADMIN_PASSWORD` or `SESSION_SIGNING_KEY` | Set both in Netlify environment variables, available to Functions, then redeploy |
| Reviewer login works but answers are missing | Candidate has not submitted, project data was stored on another deployment/provider, or incorrect storage region | Complete a new test attempt; Cloudflare D1 submissions do not migrate automatically |

**Do not upload the ZIP directly into Netlify's static deploy dropzone.** The app has server routes and persistent storage. A Git-connected Netlify deployment is needed for the complete assessment.
