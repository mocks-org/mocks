<script lang="ts">
	import type { PageProps } from './$types';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Seo from '#lib/components/seo/Seo.svelte';
	import ExamTitle from '#lib/components/ui/ExamTitle.svelte';
	import { guides } from '#lib/settings/guides';
	import { site } from '#lib/settings/site';
	import { clearAttemptSession } from '#lib/utils/attempt-session';

	let { data }: PageProps = $props();

	const homeHref = resolve('/(site)');

	/**
	 * The static pages come from the same arrays the header and footer render, so
	 * a page added to `site.ts` appears here without a second edit. `RouteId` on
	 * those arrays is what keeps every entry a real route.
	 */
	const siteLinks = [...site.headerLinks, ...site.footerLinks].filter(
		(link, index, all) => all.findIndex((other) => other.id === link.id) === index
	);

	/** `resolve()` is overloaded per route id, so narrow the union as `NavLinks` does. */
	const hrefFor = (id: (typeof siteLinks)[number]['id']) => resolve(id as '/(site)');

	const linkClass =
		'oxy-focus rounded-sm font-medium underline underline-offset-2 hover:decoration-2';
</script>

<Seo
	title="Site Map: Every Page in One List"
	description="Every page on {site.name}: the mock exams and practice mode, the accessibility statement, the policies and the project pages, in one list."
/>

<article class="mx-auto w-full max-w-5xl py-24">
	<h1 class="max-w-3xl text-5xl leading-tight font-bold tracking-tight text-balance sm:text-6xl">
		Site map
	</h1>
	<p class="mt-4 max-w-2xl text-lg leading-relaxed font-medium text-pretty text-on-surface-muted">
		Every page on {site.name}, in one place. Use it when the navigation bar is not the easiest way
		to find what you need.
	</p>

	<div class="mt-12 grid max-w-5xl gap-12 sm:grid-cols-2">
		<section aria-labelledby="site-map-practice">
			<h2
				id="site-map-practice"
				class="font-mono text-xs font-bold tracking-wider text-on-surface-muted uppercase"
			>
				Mock Exams
			</h2>
			<ul class="mt-4 space-y-3">
				<li>
					<a class={linkClass} href={homeHref}>Home</a>
				</li>
				{#each data.exams as exam (exam.slug)}
					<li>
						<a class={linkClass} href={resolve('/portal/[exam]', { exam: exam.slug })}>
							<ExamTitle title={exam.title} /> exam information
						</a>
						<span class="block text-sm text-on-surface-muted">{exam.provider}</span>
					</li>
					<li>
						<a
							class={linkClass}
							href={resolve('/portal/[exam]/attempt', { exam: exam.slug })}
							onclick={() => clearAttemptSession(exam.slug)}
						>
							Start the <ExamTitle title={exam.title} /> mock exam
						</a>
					</li>
				{/each}
			</ul>
		</section>

		{#if guides.length > 0}
			<section aria-labelledby="site-map-guides">
				<h2
					id="site-map-guides"
					class="font-mono text-xs font-bold tracking-wider text-on-surface-muted uppercase"
				>
					Study guides
				</h2>
				<ul class="mt-4 space-y-3">
					{#each guides as guide (guide.routeId)}
						<li>
							<a
								class={linkClass}
								href={resolve(guide.routeId as '/(site)')}
								aria-current={page.route.id === guide.routeId ? 'page' : undefined}
							>
								{guide.title}
							</a>
							<span class="block text-sm text-on-surface-muted">{guide.description}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<section aria-labelledby="site-map-about">
			<h2
				id="site-map-about"
				class="font-mono text-xs font-bold tracking-wider text-on-surface-muted uppercase"
			>
				About {site.name}
			</h2>
			<ul class="mt-4 space-y-3">
				{#each siteLinks as link (link.id)}
					<li>
						<a
							class={linkClass}
							href={hrefFor(link.id)}
							aria-current={page.route.id === link.id ? 'page' : undefined}
						>
							{link.label}
						</a>
					</li>
				{/each}
			</ul>
		</section>
	</div>
</article>
