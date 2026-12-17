# GitHub View Counter

A serverless GitHub Profile View Counter running on [Cloudflare Workers](https://developers.cloudflare.com/workers/), with view counts stored in [Cloudflare D1](https://developers.cloudflare.com/d1/). It is built and deployed with [`cf`](https://developers.cloudflare.com/cf/), the Cloudflare CLI.

## Usage

Add the following to your GitHub Profile `README.md`:

### Terminal Style (Default)

![Views](https://giews.xkaper.dev/xkaper001/terminal)

```markdown
![Views](https://giews.xkaper.dev/YOUR_USERNAME/terminal)
```

### Glitch Style (Coming Soon)

![Views](https://giews.xkaper.dev/xkaper001/glitch)

```markdown
![Views](https://giews.xkaper.dev/YOUR_USERNAME/glitch)
```

### Centered

To center the badge, use HTML:

<p align="center">
  <img src="https://giews.xkaper.dev/xkaper001/terminal" alt="Views"/>
</p>

```html
<p align="center">
	<img src="https://giews.xkaper.dev/YOUR_USERNAME/terminal" alt="Views" />
</p>
```

Replace `YOUR_USERNAME` with your GitHub username. Only real GitHub users are counted: anything else gets an error badge and no count.

## How it works

- `src/index.ts` is the Worker. A `GET /:username/:style` request adds one to the count for `username` and returns the badge as an SVG.
- `src/github.ts` checks that the username is a real GitHub user before counting. Names that can't be GitHub usernames are turned away without a lookup. Other names are looked up once in GitHub's API and the answer is kept in the D1 table `github_users`: a found user for 7 days, a missing one for 1 day. If GitHub is rate-limiting or down, nothing is counted or cached, except that a user found earlier keeps being counted.
- The count is kept in the D1 table `views` (see `migrations/`). Each view is a single `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` statement, so two views at the same moment are both counted.
- `cloudflare.config.ts` is the `cf` project config: the Worker name, the D1 binding `DB` and the custom domain `giews.xkaper.dev`.

## Setup

You need Node.js 22.23 or newer (24 and 26 LTS work too). `cf` does not run on Bun.

1. Install the Cloudflare CLI and sign in:

   ```sh
   npm install --global cf
   cf auth login
   ```

2. Install the project's dependencies:

   ```sh
   npm install
   ```

3. Create the D1 database and copy the `id` it prints:

   ```sh
   cf d1 create --name giews-db
   ```

   Put that id in `cloudflare.config.ts`, in place of `00000000-0000-4000-8000-000000000000`.

4. Create the tables (`views` and `github_users`) in the database:

   ```sh
   cf d1 migrations apply <DATABASE_ID> --dir migrations
   ```

   Unlike Wrangler, `cf d1 migrations apply` changes the remote database unless you pass `--local`. Run the same command again whenever a new file is added under `migrations/`; it applies only the new ones.

5. Make sure the `xkaper.dev` zone is active on the same Cloudflare account, and that no other DNS record already uses `giews.xkaper.dev`. `cf deploy` adds the custom domain, its DNS record and its certificate.

## Develop

```sh
cf d1 migrations apply <DATABASE_ID> --local --dir migrations   # once, for the local database
npm run dev                                                       # cf dev, on http://localhost:8787
```

Open `http://localhost:8787/octocat/terminal` to see a badge. To use a token locally, put `GITHUB_TOKEN=<TOKEN>` in a `.dev.vars` file, which git ignores. Local data is kept in `.cloudflare/state`.

```sh
npm test            # Worker tests in the Workers runtime
npm run check       # types, formatting and lint
```

## Deploy

```sh
npm run deploy      # cf deploy
```

Use `cf deploy --dry-run` to build and check the upload without deploying.

### GitHub token

After the first deploy, give the Worker a GitHub token. Without one, GitHub allows only 60 lookups an hour from the IP address the Worker happens to use, which other Workers share, so new users would often get the "GitHub is unavailable" badge. A [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new) with public repository access only is enough, since the Worker only reads public profiles. This reads the token without echoing it and pipes it in:

```sh
read -rs GH_TOKEN && printf '%s' "$GH_TOKEN" | cf workers secrets update GITHUB_TOKEN --worker giews --type secret_text
```

The token is optional: the Worker runs without it, at the lower limit.

### From CI

Set these instead of running `cf auth login`:

```sh
export CLOUDFLARE_API_TOKEN=<API_TOKEN>   # edit access to Workers, D1, and Workers routes and DNS on xkaper.dev
export CLOUDFLARE_ACCOUNT_ID=<ACCOUNT_ID>
npm ci && npm run deploy
```

## Moving counts over from Appwrite

The old Appwrite function kept counts in `giews_db` / `views`. To keep them, export the `slug` and `count` of each document whose slug is a GitHub username from the Appwrite console, then load them into D1:

```sh
cf d1 query <DATABASE_ID> --sql "INSERT INTO views (slug, count) VALUES ('<lowercase username>', <COUNT>) ON CONFLICT (slug) DO UPDATE SET count = excluded.count"
```

Do this before pointing your README badges at `giews.xkaper.dev`.
