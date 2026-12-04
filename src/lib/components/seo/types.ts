/**
 * Schema.org types shared by `Seo.svelte` and the `Schema.svelte` fork seam.
 *
 * Keeping the union in one module means a page can pass `schemaType` without
 * the core and the theme drifting apart.
 */

/** Page-level types, used for the `WebPage` node. */
export type PageSchemaType =
	'WebPage' | 'CollectionPage' | 'AboutPage' | 'ContactPage' | 'ProfilePage' | 'ItemPage';

/** Content types, which also get their own node beside the `WebPage`. */
export type ContentSchemaType = 'Report' | 'TechArticle' | 'Article';

/** `WebSite` is kept for compatibility and mapped to `WebPage` by the theme. */
export type SchemaType = 'WebSite' | PageSchemaType | ContentSchemaType;

/** One item in a `BreadcrumbList`. The last crumb usually has no `path`. */
export type Breadcrumb = {
	name: string;
	path?: string;
};
