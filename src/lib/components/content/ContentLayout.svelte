<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Seo from '#lib/components/seo/Seo.svelte';
	import type { Breadcrumb, SchemaType } from '#lib/seo/types';

	type ContentLayoutProps = {
		title?: string;
		subtitle?: string;
		/** Meta description. Falls back to `subtitle`, then to the site default. */
		description?: string;
		date?: string;
		/** Schema.org type for this page, for example `Article`. */
		schemaType?: SchemaType;
		/** Crumbs between Home and this page, in order. */
		breadcrumbs?: Breadcrumb[];
		children?: Snippet;
	};

	let {
		title = '',
		subtitle,
		description,
		date,
		schemaType,
		breadcrumbs,
		children
	}: ContentLayoutProps = $props();

	const displayDate = $derived.by(() => {
		if (!date) return null;
		const parsed = new Date(date);
		if (Number.isNaN(parsed.getTime())) return date;

		const y = parsed.getFullYear();
		const m = String(parsed.getMonth() + 1).padStart(2, '0');
		const d = String(parsed.getDate()).padStart(2, '0');

		return `${y}.${m}.${d}`;
	});

	/**
	 * Home > any intermediate crumbs > this page. A content file only supplies
	 * the parents it needs. The page title is always the last crumb.
	 */
	const crumbs = $derived(
		title
			? [
					{ name: 'Home', path: '/' },
					...(breadcrumbs ?? []),
					{ name: title, path: page.url.pathname }
				]
			: []
	);
</script>

<Seo
	title={title || undefined}
	description={description ?? subtitle}
	{schemaType}
	datePublished={date}
	dateModified={date}
	breadcrumbs={crumbs}
/>

<article class="mx-auto w-full max-w-prose py-24">
	{#if title}
		<h1 class="text-5xl leading-tight font-bold tracking-tight text-pretty sm:text-6xl">
			{title}
		</h1>
	{/if}
	{#if subtitle}
		<p class="mt-4 max-w-xl text-lg leading-relaxed font-medium text-pretty text-on-surface-muted">
			{subtitle}
		</p>
	{/if}
	<div
		class="prose mt-12 prose-mocks prose-h2:mt-12 prose-h2:mb-3 prose-a:underline prose-a:underline-offset-2 prose-a:transition-all prose-a:duration-300 prose-a:hover:decoration-2 prose-a:hover:underline-offset-4 prose-strong:font-semibold"
	>
		{@render children?.()}
	</div>
	{#if displayDate}
		<footer
			class="mt-12 flex items-center gap-2 font-mono text-xs font-medium text-on-surface-muted"
		>
			<span class="h-2 w-8 bg-on-surface-muted"></span>
			<span class="font-sans font-semibold">Last updated:</span>
			<time datetime={date}>{displayDate}</time>
		</footer>
	{/if}
</article>
