<script lang="ts">
	import { browser } from '$app/env';
	import { afterNavigate } from '$app/navigation';
	import type { LayoutProps } from './$types';
	import ExamFooter from '#lib/components/layout/portal/ExamFooter.svelte';
	import { AttemptNav, provideAttemptNav } from '#lib/utils/attempt-nav.svelte';

	let { data, children }: LayoutProps = $props();

	// The attempt page owns the state, the footer only reads it back.
	const nav = new AttemptNav();
	provideAttemptNav(nav);

	// The footer waits until the questions are ready, so the loading state and the
	// opening countdown have no session chrome.
	const footerReady = $derived(!nav.countingDown && nav.total > 0);

	// Move focus to the new page's main region when the attempt or exit changes
	// routes. The attempt focuses its question heading once the questions load,
	// so this is the fallback during that request.
	afterNavigate(({ from }) => {
		if (!browser || !from) return;

		const target =
			document.getElementById('question-heading') ?? document.getElementById('main-content');
		target?.focus();
	});
</script>

{@render children()}
{#if footerReady}
	<ExamFooter exam={data.exam} {nav} />
{/if}
