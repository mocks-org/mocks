<script lang="ts">
	import { page } from '$app/state';
	import { site } from '#lib/settings/site';
	import type { Breadcrumb, SchemaType } from '#lib/components/seo/types';
	import Schema from '#theme/Schema.svelte';

	const CONTENT_TYPES = new Set<SchemaType>(['Report', 'TechArticle', 'Article']);

	type Props = {
		/** Page title without the site name. Omit to fall back to the site tagline. */
		title?: string;
		/** Defaults to `site.description`. */
		description?: string;
		/** Set to false for transient or private pages that should not be indexed. */
		index?: boolean;
		/** Schema.org type. Content types also emit their own node in the theme. */
		schemaType?: SchemaType;
		/** ISO date of first publication. */
		datePublished?: string;
		/** ISO date of the last edit. */
		dateModified?: string;
		/** Crumbs between Home and the current page, in order. */
		breadcrumbs?: Breadcrumb[];
	};

	let {
		title,
		description = site.description,
		index = true,
		schemaType,
		datePublished,
		dateModified,
		breadcrumbs
	}: Props = $props();

	const documentTitle = $derived(
		title ? `${title} - ${site.name}` : `${site.name} - ${site.tagline}`
	);
	/** Canonical paths are emitted only for indexable pages. */
	const canonical = $derived(index ? new URL(page.url.pathname, site.url).href : null);
	/** An Article-style page uses `og:type=article`. Everything else is a website. */
	const ogType = $derived(schemaType && CONTENT_TYPES.has(schemaType) ? 'article' : 'website');
</script>

<svelte:head>
	<title>{documentTitle}</title>
	<meta name="description" content={description} />
	<meta property="og:type" content={ogType} />
	<meta property="og:site_name" content={site.name} />
	<meta property="og:title" content={documentTitle} />
	<meta property="og:description" content={description} />
	<meta property="og:locale" content={site.locale} />
	{#if canonical}
		<link rel="canonical" href={canonical} />
		<meta property="og:url" content={canonical} />
	{/if}
	{#if !index}
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>

<Schema
	{title}
	{description}
	{canonical}
	{index}
	{documentTitle}
	{schemaType}
	{datePublished}
	{dateModified}
	{breadcrumbs}
/>
