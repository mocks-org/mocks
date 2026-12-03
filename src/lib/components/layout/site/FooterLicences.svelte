<script lang="ts">
	import { site } from '#lib/settings/site';
	import ExternalLink from '#lib/components/ui/ExternalLink.svelte';
	import { cn } from '#lib/utils/cn';

	let { class: className }: { class?: string } = $props();
</script>

<nav aria-label="Licence links">
	<small class={cn('inline-flex flex-wrap items-center gap-2 font-semibold', className)}>
		{#each site.licenseLinks as license, index (license.label)}
			{@const prefix = license.prefix ? `${license.prefix} ` : ''}
			{#if index > 0}
				<span class="size-1 rounded bg-on-surface-muted" aria-hidden="true"></span>
			{/if}
			<!-- The prefix stays inside the link so its purpose survives link-only navigation (SC2.4.9) -->
			<ExternalLink
				href={license.href}
				class="inline-flex min-h-11 min-w-11 items-center justify-center no-underline"
			>
				<span class="underline underline-offset-2">{prefix}{license.label}</span>
				<span class="sr-only">licence</span>
			</ExternalLink>
		{/each}
	</small>
</nav>
