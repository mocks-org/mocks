<script lang="ts">
	import { onMount } from 'svelte';
	import { DropdownMenu } from 'bits-ui';
	import Button from '#lib/components/ui/Buttons.svelte';
	import { FullscreenState } from '#lib/utils/fullscreen.svelte';
	import type { ExamTimerSession } from '#lib/utils/exam-timer-session.svelte';
	//Icons
	import IconChevronDown from '~icons/oxy/chevron-down';
	interface Props {
		session: ExamTimerSession;
		onSubmit: () => void;
		onExit: () => void;
	}

	let { session, onSubmit, onExit }: Props = $props();

	const fullscreen = new FullscreenState();

	onMount(() => {
		fullscreen.init();
		return () => fullscreen.destroy();
	});

	const itemClass =
		'oxy-focus flex cursor-pointer items-center rounded px-2 py-2 text-left font-medium outline-none select-none data-disabled:cursor-not-allowed data-disabled:opacity-60 data-highlighted:bg-surface-muted gap-2 min-h-11';
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger class="group">
		{#snippet child({ props })}
			<Button
				{...props}
				type="button"
				variant="ghost"
				size="sm"
				aria-label="Menu with exam options"
			>
				Menu <IconChevronDown
					class="transition-transform duration-300 group-data-[state=open]:rotate-180"
					aria-hidden="true"
				/>
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Portal>
		<!-- 
			The menu is portaled to <body>, outside every landmark. The labelled 
			region keeps its content inside one for axe's region rule. 
		-->
		<div role="region" aria-label="Exam options">
			<DropdownMenu.Content
				align="end"
				sideOffset={3}
				class="oxy-focus z-50 min-w-46 rounded border-2 border-on-surface-muted bg-surface-accent p-1 text-sm shadow-md"
			>
				<DropdownMenu.Group>
					<DropdownMenu.GroupHeading
						class="px-2 pt-1 pb-1.5 text-[11px] font-bold tracking-wide text-on-surface-muted uppercase"
					>
						Timer
					</DropdownMenu.GroupHeading>
					<DropdownMenu.Item class={itemClass} onSelect={() => session.toggleCollapsed()}>
						{session.collapsed ? 'Show timer' : 'Hide timer'}
					</DropdownMenu.Item>
					<DropdownMenu.Item
						class={itemClass}
						disabled={!session.canTogglePaused}
						onSelect={() => session.togglePaused()}
					>
						{session.paused ? 'Resume timer' : 'Pause timer'}
					</DropdownMenu.Item>
				</DropdownMenu.Group>

				{#if fullscreen.supported}
					<DropdownMenu.Separator class="my-1 h-px bg-on-surface-muted/40" />
					<DropdownMenu.Item class={itemClass} onSelect={() => fullscreen.toggle()}>
						{fullscreen.active ? 'Exit fullscreen' : 'Enter fullscreen'}
					</DropdownMenu.Item>
				{/if}

				<DropdownMenu.Separator class="my-1 h-px bg-on-surface-muted/40" />
				<DropdownMenu.Item class={itemClass} onSelect={onSubmit}>Submit exam</DropdownMenu.Item>
				<DropdownMenu.Item class="{itemClass} text-on-wrong-surface" onSelect={onExit}>
					Exit exam
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</div>
	</DropdownMenu.Portal>
</DropdownMenu.Root>
