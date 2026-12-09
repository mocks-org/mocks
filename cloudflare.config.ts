// Cloudflare Worker configuration for adapter-cloudflare 10+.
//
// The adapter reads this file instead of `wrangler.jsonc`, and the `cf` CLI
// uses it to generate binding types and to deploy. `wrangler.jsonc` stays the
// uncommitted source of truth for the D1 database id, so local data written by
// `wrangler d1` and the data the adapter reads during `vite dev`/`vite preview`
// live in the same place. Run `pnpm wrangler:init` before the first build.
import { existsSync, readFileSync } from 'node:fs';
import { bindings, defineConfig } from 'cf/config';

const PLACEHOLDER_ID = '00000000-0000-0000-0000-000000000000';

/**
 * Read the D1 database name and id from `wrangler.jsonc` so the adapter and the
 * `wrangler d1` scripts persist local data under the same key, and so renaming
 * the database only requires editing that one file. `wrangler.jsonc` is JSONC,
 * so strip comments before parsing.
 *
 * `pnpm install` runs `svelte-kit sync`, which loads this file before
 * `pnpm wrangler:init` has run. Fall back to the placeholder from
 * `wrangler.example.jsonc` so a fresh clone installs cleanly.
 */
function database(): { name: string; id: string } {
	const path = new URL('./wrangler.jsonc', import.meta.url);

	if (!existsSync(path)) {
		return { name: 'mocks-db', id: PLACEHOLDER_ID };
	}

	const source = readFileSync(path, 'utf8');
	const json = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
	const config = JSON.parse(json) as {
		d1_databases?: { database_name?: string; database_id?: string }[];
	};
	const binding = config.d1_databases?.[0];
	const id = binding?.database_id?.trim();

	if (!id) {
		throw new Error(
			'wrangler.jsonc has no d1_databases[0].database_id. Run `pnpm wrangler:init` first.'
		);
	}

	return { name: binding?.database_name?.trim() || 'mocks-db', id };
}

export default defineConfig({
	worker: {
		name: 'mocks',
		compatibilityDate: '2026-11-04',
		compatibilityFlags: ['nodejs_als'],
		env: {
			DB: bindings.d1(database())
		},
		workersDev: true,
		previewUrls: true,
		observability: {
			logs: { enabled: true, invocationLogs: true },
			traces: { enabled: true }
		}
	}
});
