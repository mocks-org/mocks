<script lang="ts">
	import { browser } from '$app/env';
	import { afterNavigate } from '$app/navigation';
	import type { LayoutProps } from './$types';
	import ExamFooter from '#lib/components/layout/portal/ExamFooter.svelte';
	import { AttemptNav, provideAttemptNav } from '#lib/utils/attempt-nav.svelte';

	let { data, children }: LayoutProps = $props();

	// The footer is rendered here, the attempt page owns the state, so the page
	// registers its handlers on this object and the footer reads them back.
	const nav = new AttemptNav();
	provideAttemptNav(nav);

	// Move focus to the new page's main region when the lobby, attempt, or exit
	// changes routes. The attempt focuses its question heading once the questions
	// load, so this is the fallback duting that request.
	afterNavigate(({ from }) => {
		if (!browser || !from) return;

		const target =
			document.getElementById('question-heading') ?? document.getElementById('main-content');
		target?.focus();
	});
</script>

{@render children()}
<ExamFooter exam={data.exam} {nav} />
