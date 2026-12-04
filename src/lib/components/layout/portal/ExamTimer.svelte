<script lang="ts">
	import { formatSpokenTimer } from '#lib/utils/exam-timer';
	import type { ExamTimerSession } from '#lib/utils/exam-timer-session.svelte';

	// Icons
	import IconTime from '~icons/oxy/clock-fading';

	interface Props {
		session: ExamTimerSession;
	}

	let { session }: Props = $props();
</script>

<!--
	Display only. The countdown state lives in ExamTimerSession so the header
	menu (pause, hide) and this clock cannot disagree.
-->
<div role="group" aria-label="Exam timer" class="flex items-center text-on-surface">
	<span
		class={session.collapsed
			? 'flex items-center justify-center px-1'
			: 'flex min-h-11 items-center gap-1.5 px-1 py-1 sm:px-2'}
		aria-hidden="true"
	>
		<IconTime class="size-4 shrink-0" aria-hidden="true" />
		{#if !session.collapsed}
			<span class="font-mono text-sm font-semibold tabular-nums">{session.displayTime}</span>
			{#if !session.started || session.paused}
				<span class="text-[11px] font-medium tracking-wide text-dark uppercase">(Paused)</span>
			{/if}
		{/if}
	</span>

	<span role="timer" aria-live="off" aria-atomic="true" class="sr-only">
		{!session.started || session.paused ? 'Timer paused at' : 'Time remaining:'}
		{formatSpokenTimer(session.displaySeconds)}
	</span>
	<span class="sr-only">{session.modeDescription}</span>

	<div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
		{session.politeAnnouncement}
	</div>
	<div class="sr-only" role="alert" aria-atomic="true">{session.assertiveAnnouncement}</div>
</div>
