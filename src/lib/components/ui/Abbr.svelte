<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils/cn';

	let {
		title,
		class: className,
		children
	}: { title?: string; class?: string; children: Snippet } = $props();
</script>

<abbr {title} class={cn('underline decoration-dotted decoration-2', className)}>
	{@render children()}
</abbr>
