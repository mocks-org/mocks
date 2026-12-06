<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Button from '#lib/components/ui/Buttons.svelte';

	interface Props {
		/** Called once, when the countdown reaches zero or the user skips it. */
		onComplete: () => void;
	}

	let { onComplete }: Props = $props();

	let count = $state(3);
	let announcement = $state('Starting in 3 seconds. Press Start now to skip the countdown.');
	let startNowButton: HTMLElement | null = $state(null);
	let interval: number | undefined;
	let finished = false;

	const caption = $derived(
		count === 3 ? 'Are you ready?' : count === 2 ? "Let's go!" : 'Good luck.'
	);

	// The attempt owns the timer, so this only counts down and hands control back
	// once the three seconds are up. The timer starts after it returns, which
	// keeps the countdown from eating exam time.
	onMount(() => {
		const startedAt = Date.now();

		interval = window.setInterval(() => {
			const remaining = 3 - Math.floor((Date.now() - startedAt) / 1000);

			if (remaining <= 0) {
				finish();
				return;
			}

			count = remaining;
		}, 100);

		void tick().then(() => startNowButton?.focus());

		return () => clearInterval(interval);
	});

	function finish() {
		if (finished) return;

		finished = true;
		clearInterval(interval);
		interval = undefined;
		announcement = 'Starting the exam.';
		onComplete();
	}
</script>

<p class="sr-only" role="status" aria-live="polite">{announcement}</p>

<div class="flex flex-col items-center justify-center gap-6 text-center">
	<h1 class="text-xs font-bold tracking-wide text-on-surface-muted uppercase">Starting the exam</h1>

	{#key count}
		<p
			class="countdown-digit font-mono text-[clamp(7rem,28vw,12rem)] leading-none font-extrabold text-primary-accent"
			aria-hidden="true"
		>
			{count}
		</p>
	{/key}

	<p class="text-2xl font-bold text-balance">{caption}</p>

	<Button type="button" variant="secondary" size="lg" bind:ref={startNowButton} onclick={finish}>
		Start now
	</Button>
</div>

<style>
	@keyframes countdown-pop {
		from {
			opacity: 0;
			transform: scale(0.8);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	.countdown-digit {
		animation: countdown-pop 320ms ease-out;
	}

	@media (prefers-reduced-motion: reduce) {
		.countdown-digit {
			animation: none;
		}
	}
</style>
