# GitHub View Counter

[giews.xkaper.dev](https://giews.xkaper.dev) shows how to add the badge, and lets anyone type a GitHub username to see its total views, its views per day and a preview of its badge. Looking a user up there never adds a view.

A serverless GitHub Profile View Counter running on [Cloudflare Workers](https://developers.cloudflare.com/workers/), with view counts stored in [Cloudflare D1](https://developers.cloudflare.com/d1/). It is built and deployed with [`cf`](https://developers.cloudflare.com/cf/), the Cloudflare CLI.

## Usage

Add the following to your GitHub Profile `README.md`:

### Templates

There are 101 badge templates. Browse them all, with previews and a copy button for each, at [giews.xkaper.dev/-/templates](https://giews.xkaper.dev/-/templates). Pick one by adding its name to the URL; every template counts the view the same way.

The five classics:

| Template           | URL                                              |
| ------------------ | ------------------------------------------------ |
| Terminal (default) | `https://giews.xkaper.dev/YOUR_USERNAME`         |
| Glitch (animated)  | `https://giews.xkaper.dev/YOUR_USERNAME/glitch`  |
| Flat               | `https://giews.xkaper.dev/YOUR_USERNAME/flat`    |
| Sunset             | `https://giews.xkaper.dev/YOUR_USERNAME/sunset`  |
| Minimal            | `https://giews.xkaper.dev/YOUR_USERNAME/minimal` |

The other 96 are eight layouts (`flat`, `pill`, `outline`, `gradient`, `neon`, `lcd`, `odometer`, `segment`) in twelve colours (`ember`, `ocean`, `forest`, `grape`, `rose`, `slate`, `mint`, `gold`, `sky`, `cherry`, `mono`, `midnight`), named `layout-colour`:

```markdown
![Views](https://giews.xkaper.dev/YOUR_USERNAME/neon-grape)
```

`/YOUR_USERNAME/terminal` also gives the terminal badge, and so does any name that isn't a template.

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
- `src/badges.ts` is the template registry and draws the five classics. `src/templates.ts` has the eight layouts and twelve colour themes that make up the rest. `src/svg.ts` has the terminal badge and the error badge.
- `src/github.ts` checks that the username is a real GitHub user before counting. Names that can't be GitHub usernames are turned away without a lookup. Other names are looked up once in GitHub's API and the answer is kept in the D1 table `github_users`: a found user for 7 days, a missing one for 1 day. If GitHub is rate-limiting or down, nothing is counted or cached, except that a user found earlier keeps being counted.
- `public/` is the landing page and the templates page at `/-/templates` (plain HTML, CSS and JavaScript). The templates page sits under `/-/` because no GitHub username can be `-`, so its address can never take a real user's badge URL. The Vite build turns it into the Worker's static assets, which are served before the Worker runs, so `/` shows the page and every other path reaches the Worker.
- `src/api.ts` has the read-only lookups the page uses:
  - `GET /api/views/:username` returns JSON: `username`, total `views`, `trackedSince` (the first day with daily counts, or `null`) and `history`, the last 90 UTC days as `{ day, views }`. A real user with no views gets `0`. It answers 400 for a name that can't be a GitHub username, 404 for a user GitHub doesn't know and 503 when GitHub can't be reached.
  - `GET /api/badge/:username/:style?` returns the badge in that template with the current count.
  - `GET /api/preview/:template?n=1234` draws a template with the number given. It reads and counts nothing and may be cached for a day, so the pages use it for their previews.
  - `GET /api/templates` lists every template's name, title and category.
- Each view also adds one to today's row in the D1 table `daily_views`, for the history chart. Daily counts start once that table exists, so the history begins on that day even for older badges.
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

4. Create the tables (`views`, `github_users` and `daily_views`) in the database:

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

Open `http://localhost:8787/` for the landing page and `http://localhost:8787/octocat/terminal` for a badge. To use a token locally, put `GITHUB_TOKEN=<TOKEN>` in a `.dev.vars` file, which git ignores. Local data is kept in `.cloudflare/state`.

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
