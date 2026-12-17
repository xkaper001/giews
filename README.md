# GitHub View Counter

A serverless GitHub Profile View Counter running on [Cloudflare Workers](https://developers.cloudflare.com/workers/), with view counts stored in [Cloudflare D1](https://developers.cloudflare.com/d1/). It is built and deployed with [`cf`](https://developers.cloudflare.com/cf/), the Cloudflare CLI.

## Usage

Add the following to your GitHub Profile `README.md`:

### Terminal Style (Default)

![Views](https://giews.xkaper.dev/xkaper001-giews/terminal)

```markdown
![Views](https://giews.xkaper.dev/YOUR_USERNAME_OR_ID/terminal)
```

### Glitch Style (Coming Soon)

![Views](https://giews.xkaper.dev/xkaper001-giews/glitch)

```markdown
![Views](https://giews.xkaper.dev/YOUR_USERNAME_OR_ID/glitch)
```

### Centered

To center the badge, use HTML:

<p align="center">
  <img src="https://giews.xkaper.dev/xkaper001-giews/terminal" alt="Views"/>
</p>

```html
<p align="center">
	<img src="https://giews.xkaper.dev/YOUR_USERNAME_OR_ID/terminal" alt="Views" />
</p>
```

Replace `YOUR_USERNAME_OR_ID` with a unique identifier (e.g., your GitHub username).

## How it works

- `src/index.ts` is the Worker. A `GET /:slug/:style` request adds one to the count for `slug` and returns the badge as an SVG.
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

4. Create the `views` table in the database:

   ```sh
   cf d1 migrations apply <DATABASE_ID> --dir migrations
   ```

   Unlike Wrangler, `cf d1 migrations apply` changes the remote database unless you pass `--local`.

5. Make sure the `xkaper.dev` zone is active on the same Cloudflare account, and that no other DNS record already uses `giews.xkaper.dev`. `cf deploy` adds the custom domain, its DNS record and its certificate.

## Develop

```sh
cf d1 migrations apply <DATABASE_ID> --local --dir migrations   # once, for the local database
npm run dev                                                       # cf dev, on http://localhost:8787
```

Open `http://localhost:8787/test/terminal` to see a badge. Local data is kept in `.cloudflare/state`.

```sh
npm test            # Worker tests in the Workers runtime
npm run check       # types, formatting and lint
```

## Deploy

```sh
npm run deploy      # cf deploy
```

Use `cf deploy --dry-run` to build and check the upload without deploying.

### From CI

Set these instead of running `cf auth login`:

```sh
export CLOUDFLARE_API_TOKEN=<API_TOKEN>   # edit access to Workers, D1, and Workers routes and DNS on xkaper.dev
export CLOUDFLARE_ACCOUNT_ID=<ACCOUNT_ID>
npm ci && npm run deploy
```

## Moving counts over from Appwrite

The old Appwrite function kept counts in `giews_db` / `views`. To keep them, export the `slug` and `count` of each document from the Appwrite console, then load them into D1:

```sh
cf d1 query <DATABASE_ID> --sql "INSERT INTO views (slug, count) VALUES ('<SLUG>', <COUNT>) ON CONFLICT (slug) DO UPDATE SET count = excluded.count"
```

Do this before pointing your README badges at `giews.xkaper.dev`.
