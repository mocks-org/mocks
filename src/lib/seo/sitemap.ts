const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';

function escapeXml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

/** One page in the sitemap. `lastmod` is the date that page's content changed. */
export type SitemapEntry = {
	/** Site path, for example `/about`. */
	path: string;
	/** ISO date of the last content change for this page (`YYYY-MM-DD`). */
	lastmod?: string;
};

/**
 * Builds a `sitemap.xml` document from site pages.
 * Paths are resolved against `origin` and deduplicated, so the homepage can be
 * listed both directly and as a nav link without appearing twice. The origin
 * comes from `site.url`. Paths come from `resolve()` so the base path and route
 * groups are handled by SvelteKit.
 *
 * Each entry may carry its own `lastmod`, `fallbackLastmod` fills the entries
 * that have none. Prefer the per-entry date: a single date for every URL marks
 * unchanged pages as modified, and crawlers discount a `lastmod` that is not
 * accurate.
 *
 * `lastmod` is optional. Pass a real content date (`YYYY-MM-DD`), not the
 * current time: a date that is always "now" is ignored by crawlers!!!
 */
export function buildSitemap(
	entries: readonly SitemapEntry[],
	origin: string,
	fallbackLastmod?: string
): string {
	const base = origin.endsWith('/') ? origin : `${origin}/`;
	const lastmodByUrl = new Map<string, string | undefined>();

	for (const { path, lastmod } of entries) {
		const url = new URL(path, base).href;
		const date = lastmod ?? fallbackLastmod;
		// Keep the first entry for a URL, but let a later date fill an empty one.
		if (!lastmodByUrl.has(url) || (date && !lastmodByUrl.get(url))) {
			lastmodByUrl.set(url, date);
		}
	}

	const urls = [...lastmodByUrl]
		.map(([url, lastmod]) => {
			const lines = [`\t\t<loc>${escapeXml(url)}</loc>`];
			if (lastmod) lines.push(`\t\t<lastmod>${escapeXml(lastmod)}</lastmod>`);
			return `\t<url>\n${lines.join('\n')}\n\t</url>`;
		})
		.join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="${SITEMAP_NS}">
${urls}
</urlset>
`;
}
