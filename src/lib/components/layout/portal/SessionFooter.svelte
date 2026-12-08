<script lang="ts">
	import type { Snippet } from 'svelte';
	import { untrack } from 'svelte';
	import Button from '#lib/components/ui/Buttons.svelte';
	import type { AttemptNav } from '#lib/utils/attempt-nav.svelte';
	// Icons
	import IconArrowLeft from '~icons/oxy/arrow-left';
	import IconReview from '~icons/oxy/list-todo';

	interface Props {
		nav: AttemptNav;
		/** The right-hand action: Next/Submit in the attempt, Check/Next in practice. */
		action: Snippet;
	}

	let { nav, action }: Props = $props();

	let reviewButton = $state<HTMLElement | null>(null);

	// The page opens the Review dialog; returning focus to the counter keeps the
	// keyboard where the user left it.
	untrack(() => {
		nav.focusReview = () => reviewButton?.focus();
	});
</script>

<!--
	Fixed navigation shared by the timed attempt and practice. The pages supply
	their own right-hand action, so the session shell stays identical.
-->
<footer
	class="fixed inset-x-0 bottom-0 z-20 border-t border-on-surface-muted bg-surface-accent px-2 py-1 sm:px-4"
>
	<div class="mx-auto my-1 flex min-h-11 w-full max-w-8xl items-center justify-center gap-2">
		<div class="flex w-full max-w-xl min-w-0 justify-between">
			{#if nav.total > 0}
				<Button
					variant="ghost"
					size="sm"
					type="button"
					class="px-2 sm:px-4"
					disabled={nav.currentIndex === 0}
					onclick={() => nav.goTo(nav.currentIndex - 1)}
				>
					<IconArrowLeft class="size-4" aria-hidden="true" />
					Previous
				</Button>

				<Button
					variant="ghost"
					size="sm"
					type="button"
					class="gap-1 px-2 font-mono tabular-nums"
					aria-haspopup="dialog"
					bind:ref={reviewButton}
					onclick={() => nav.onReview()}
				>
					{nav.currentIndex + 1} / {nav.total}<IconReview
						class="size-4.5"
						aria-hidden="true"
					/><span class="sr-only">. Review questions</span>
				</Button>

				{@render action()}
			{/if}
		</div>
	</div>
</footer>
