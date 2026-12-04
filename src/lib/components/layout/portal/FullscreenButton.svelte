<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '#lib/components/ui/Buttons.svelte';
	import Tooltip from '#lib/components/ui/Tooltip.svelte';
	import { FullscreenState } from '#lib/utils/fullscreen.svelte';

	// Icons
	import IconFullscreen from '~icons/oxy/fullscreen';
	import IconMinimize from '~icons/oxy/minimize';

	const fullscreen = new FullscreenState();

	onMount(() => {
		fullscreen.init();
		return () => fullscreen.destroy();
	});

	const label = $derived(fullscreen.active ? 'Exit fullscreen' : 'Enter fullscreen');
</script>

{#if fullscreen.supported}
	<Tooltip text={label} side="bottom" class="bg-surface-accent">
		{#snippet trigger({ props })}
			<Button
				{...props}
				type="button"
				variant="ghost"
				size="icon"
				aria-label={label}
				onclick={() => fullscreen.toggle()}
				class="hidden lg:inline-flex"
			>
				{#if fullscreen.active}
					<IconMinimize class="size-4" aria-hidden="true" />
				{:else}
					<IconFullscreen class="size-4" aria-hidden="true" />
				{/if}
			</Button>
		{/snippet}
	</Tooltip>
{/if}
