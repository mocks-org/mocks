import { env } from 'cloudflare:workers';
import { resolve } from '$app/paths';
import type { RouteId } from '$app/types';
import { buildSitemap, type SitemapEntry } from '#lib/seo/sitemap';
import { guides } from '#lib/settings/guides';
import { site } from '#lib/settings/site';
import { getBankRepository } from '#lib/server/repositories';
import type { RequestHandler } from './$types';

/**
 * `resolve()` is overloaded per route id, so a union of static ids matches no
 * overload. Header and footer links are documented as static routes, the same
 * narrowing `NavLinks.svelte` uses.
 */
const hrefFor = (id: RouteId) => resolve(id as '/(site)');

/**
 * A content page owns its date in frontmatter, and mdsvex re-exports that as
 * `metadata`. Reading it here keeps one source of truth: `ContentLayout`
 * already feeds the same date to schema.org `datePublished`/`dateModified`.
 */
const contentPages = import.meta.glob<{ metadata?: { date?: unknown } }>(
	'/src/routes/**/+page.svx',
	{ eager: true }
);

/** `/(site)/about/+page.svx` -> `/about`. Route groups do not appear in URLs. */
function routePath(file: string): string {
	const path = file
		.replace(/^\/src\/routes/, '')
		.replace(/\/\([^)]*\)/g, '')
		.replace(/\/\+page\.svx$/, '');
	return path === '' ? '/' : path;
}

/**
 * `resolve()` returns a path relative to the current document (`./about`), so
 * compare on the pathname rather than on the raw string.
 */
function pathname(path: string): string {
	return new URL(path, `${site.url}/`).pathname;
}

function isoDate(value: unknown): string | undefined {
	if (typeof value === 'string') return value;
	if (value instanceof Date) return value.toISOString().slice(0, 10);
	return undefined;
}

const lastmodByPath = new Map<string, string>();
for (const [file, module] of Object.entries(contentPages)) {
	const date = isoDate(module.metadata?.date);
	if (date) lastmodByPath.set(routePath(file), date);
}

/**
 * Pages without frontmatter dates. The homepage and the generated site map
 * change with the site chrome, so they follow `site.contentUpdatedAt`.
 * Exam pages take their date from the seeded pack release (`releasedAt`), so
 * the date shown on the page and the sitemap cannot disagree.
 */
const manualLastmod: Record<string, string> = {
	'/': site.contentUpdatedAt,
	'/site-map': site.contentUpdatedAt
};

/**
 * Generated per request because the exam list lives in D1, not in `content/`.
 * Installing a pack and seeding the database adds its exam page to the sitemap
 * without a code or file change.
 * The attempt path is intentionally absent, since it is a session entry point,
 * not a standalone result and of no SEO value.
 */
export const GET: RequestHandler = async ({ platform }) => {
	const repository = getBankRepository(platform?.env.DB ?? env.DB);
	const exams = await repository.listExams();

	const staticPaths = [
		resolve('/(site)'),
		...site.headerLinks.map(({ id }) => hrefFor(id)),
		...site.footerLinks.map(({ id }) => hrefFor(id)),
		...guides.map(({ routeId }) => hrefFor(routeId))
	];

	const entries: SitemapEntry[] = [
		...staticPaths.map((path) => ({
			path,
			lastmod: lastmodByPath.get(pathname(path)) ?? manualLastmod[pathname(path)]
		})),
		// The timed attempt is `noindex`, so only the exam page is listed.
		...exams.map(({ slug, releasedAt }) => ({
			path: resolve('/portal/[exam]', { exam: slug }),
			lastmod: releasedAt ?? undefined
		}))
	];

	return new Response(buildSitemap(entries, site.url, site.contentUpdatedAt), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
