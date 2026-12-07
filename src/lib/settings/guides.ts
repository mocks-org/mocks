import type { RouteId } from '$app/types';

/**
 * Study guides, one entry per article. A guide page lives under an exam.
 * For example `/cpacc/guides/how-to-prepare`.
 *
 * The header menu and the site map read this array, so a new article is added
 * in one place.
 * The page frontmatter stays the source of truth for the article's own title,
 * description, date and schema. The sitemap reads `date` from the `.svx` file,
 * not from here. Keep the two in step.
 */
export type Guide = {
	/** Last path segment. The page lives at `<exam>/guides/<slug>`. */
	slug: string;
	/** Route id, so a renamed page fails the type check instead of 404ing. */
	routeId: RouteId;
	/** Exam slug the guide belongs to, used to group it in the header menu. */
	exam: string;
	/** Page title, without the site name. */
	title: string;
	/** One sentence, used in link lists. */
	description: string;
};

/**
 * Upstream ships no guides, so the header menu, the sitemap and the site map
 * show no guide links. A fork that publishes articles adds one entry per page,
 * and every one of them picks it up without another edit.
 */
export const guides: readonly Guide[] = [];
