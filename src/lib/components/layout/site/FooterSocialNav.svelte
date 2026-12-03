<script lang="ts">
	import { site } from '#lib/settings/site';
	import ExternalLink from '#lib/components/ui/ExternalLink.svelte';
	import { cn } from '#lib/utils/cn';

	let { class: className }: { class?: string } = $props();
</script>

{#if site.social.length > 0}
	<nav aria-label={`${site.name} social links`} class={cn(className)}>
		<small class="inline-flex flex-wrap items-center gap-2 font-semibold">
			{#each site.social as profile, index (profile.href)}
				{@const context = `${site.name} on `}
				{#if index > 0}
					<span class="size-1 rounded bg-on-surface-muted" aria-hidden="true"></span>
				{/if}
				<!-- The site name makes the link purpose survive link-only navigation (SC 2.4.9) -->
				<ExternalLink
					href={profile.href}
					class="inline-flex min-h-11 min-w-11 items-center justify-center no-underline"
				>
					<span class="underline underline-offset-2">
						<span class="sr-only">{context}</span>{profile.label}
					</span>
				</ExternalLink>
			{/each}
		</small>
	</nav>
{/if}
