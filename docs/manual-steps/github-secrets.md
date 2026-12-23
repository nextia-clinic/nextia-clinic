# Pipeline token, GitHub secrets, and required checks

A by-hand task for the owner. The deploy pipeline
(`.github/workflows/deploy-dev.yml`) deploys to the Cloudflare **dev**
environment on every merge to `main`. For that it needs its **own** Cloudflare
API token — separate from the one you load into your terminal — stored as a
**GitHub Actions secret**, never in the repo. You will also make the checks
**required** so nothing reaches `main` without passing them.

Do the three parts in order. When all three are done, merging a pull request
into `main` will run the checks and then deploy to dev automatically — and no
one will ever deploy by hand (CLAUDE.md §6).

> **Never put a token, key, or secret in this file, in the repo, in chat, or in
> a screenshot.** Secrets live only in KeePass and in GitHub's encrypted
> secrets store. This guide refers to the pipeline token only by its KeePass
> entry name **`Cloudflare — pipeline dev deploy token`**.

## Why a separate, limited token for the pipeline

The token you load into your own terminal
([`cloudflare-token.md`](cloudflare-token.md)) is yours. The pipeline needs its
own so that:

- If the pipeline token leaks, you revoke **just it** without disrupting your
  own work — and vice versa.
- GitHub (not you) holds it, encrypted, and only hands it to a running job.
- You can see in the Cloudflare audit log which actions came from the pipeline
  versus from you.

It is scoped to only what a dev deploy needs — **Workers**, **D1**, and **R2**
on the clinic account — and nothing else (CLAUDE.md §1, least privilege).

## Part A — Create the pipeline's Cloudflare token

Follow [`cloudflare-token.md`](cloudflare-token.md) Part A, with these
differences:

1. Name it clearly for the pipeline, e.g. **`pipeline-dev-deploy`**, so it is
   easy to tell apart from your personal token in the API Tokens list.
2. Under **Permissions**, add exactly these **Account** rows — the same three a
   dev deploy needs:
   - **Account** → **Workers Scripts** → **Edit**
   - **Account** → **D1** → **Edit**
   - **Account** → **Workers R2 Storage** → **Edit**

   Add nothing else — no DNS, no billing, no Zone, no other account scope.
3. Under **Account Resources**, choose **Include** → **Specific account** →
   **nextia.clinic**. Not "All accounts".
4. Under **TTL**, set an **End Date** (about **90 days** out) and put a calendar
   reminder to rotate it a few days before. A rotated token is just a new value
   in the same KeePass entry and the same GitHub secret (Part B).
5. **Create Token**, then — before leaving the page, while the value is shown
   once — go straight to Part B. Do not copy it into chat or a document.
6. Store it in KeePass under a **new** entry named exactly
   **`Cloudflare — pipeline dev deploy token`** (KeePass Password field). In the
   Notes field record its expiry date and the three permissions. Add this entry
   to the table in [`accounts.md`](accounts.md).

## Part B — Add the secrets to GitHub

The pipeline reads two values from GitHub's encrypted secrets store:

| Secret name | What it is | Where to get it |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | the pipeline token from Part A | KeePass entry `Cloudflare — pipeline dev deploy token` |
| `CLOUDFLARE_ACCOUNT_ID` | the `nextia.clinic` account ID (not a secret, but kept here so it is not hard-coded) | Cloudflare dashboard → **Workers & Pages** → **Account details**, or `npx wrangler whoami` |

Add them as **repository** secrets:

1. In a browser, go to the repository on GitHub (`nextia-clinic` org) →
   **Settings** → **Secrets and variables** → **Actions**.
2. Click **New repository secret**.
3. Name: `CLOUDFLARE_API_TOKEN`. Secret: paste the pipeline token value from
   the KeePass entry (copy from KeePass straight into this field; do not display
   it elsewhere). Click **Add secret**.
4. Click **New repository secret** again. Name: `CLOUDFLARE_ACCOUNT_ID`. Secret:
   the account ID. Click **Add secret**.

   > GitHub masks these in logs and never shows them again after saving. If you
   > need to change one, open it and choose **Update**.

5. You should now see both secrets listed (values hidden) under **Repository
   secrets**.

## Part C — Make the checks required on `main`

This stops anything from merging into `main` until the checks pass, and keeps
`main` free of direct pushes (CLAUDE.md §6). The check names come from the jobs
in `.github/workflows/checks.yml`: **`test`** and **`secret-scan`**.

> The two check names only appear in the list below **after** they have run at
> least once. If you don't see them yet, open the pull request created for this
> work first (it runs the checks), then come back here.

1. On GitHub, go to the repository → **Settings** → **Branches** (under "Code
   and automation").
2. Under **Branch protection rules**, click **Add branch ruleset** (or **Add
   rule** on the classic screen). Target branch: **`main`**.
3. Turn on **Require a pull request before merging** (direct pushes to `main`
   are then blocked).
4. Turn on **Require status checks to pass before merging**, and also
   **Require branches to be up to date before merging**.
5. In the search box for required checks, add both:
   - **`test`**
   - **`secret-scan`**
6. Save the rule.

From now on: a pull request must pass **test** and **secret-scan** before it can
merge, and on merge the **Deploy (dev)** workflow runs the same checks again and
then deploys to dev.

## Part D — Check it worked

1. The pull request for this work should show two checks, **test** and
   **secret-scan**, and the **merge** button should be blocked until both are
   green (and require a pull request, per Part C).
2. After you merge, open the repository's **Actions** tab and watch the
   **Deploy (dev)** run: the `checks` job runs first, then `deploy`. A green
   run means the dev Worker was deployed by the pipeline.
3. If `deploy` fails with an authentication error, re-check Part B — the
   `CLOUDFLARE_API_TOKEN` secret is probably missing, mistyped, or expired
   (recreate via Part A and **Update** the secret).

## If the pipeline token is ever shown by mistake

Treat it as compromised and act now — it can change Workers, D1, and R2:

1. **Revoke it** at https://dash.cloudflare.com → **My Profile** →
   **API Tokens** → find `pipeline-dev-deploy` → **Roll** or **Delete**.
2. **Create a fresh token** (Part A), new expiry.
3. **Update KeePass** (`Cloudflare — pipeline dev deploy token`) with the new
   value.
4. **Update the GitHub secret** `CLOUDFLARE_API_TOKEN` (Part B → **Update**).
5. **Check the Cloudflare audit log** for actions you did not take.
