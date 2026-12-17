import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "giews",
		compatibilityDate: "2026-12-08",
		entrypoint,
		// Serve the badges from the custom domain only. The xkaper.dev zone must be
		// on the same Cloudflare account; `cf deploy` creates the DNS record and
		// certificate for giews.xkaper.dev.
		domains: ["giews.xkaper.dev"],
		workersDev: false,
		observability: { enabled: true },
		env: {
			// Replace the id with the one printed by `cf d1 create --name giews-db`.
			DB: bindings.d1({ name: "giews-db", id: "00000000-0000-4000-8000-000000000000" }),
		},
	},
});
