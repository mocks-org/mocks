<script lang="ts">
	import SkipLink from '#lib/components/layout/site/SkipLink.svelte';
	import HeaderBrand from '#lib/components/layout/site/HeaderBrand.svelte';
	import HeaderNav from '#lib/components/layout/site/HeaderNav.svelte';
</script>

<!--
	FORK-OWNED FILE -- the site header skin.
	Layout, spacing, type scale and which parts appear are yours to change.
	Do not add aria-*, role, tabindex or landmark elements here: those live in
	the #lib components above so accessibility fixes reach every fork.
	Run `pnpm theme:check` after editing.
-->
<SkipLink />
<div
	class="mx-auto flex min-h-11 w-full max-w-8xl flex-wrap items-center justify-between gap-4 px-3 py-2 sm:px-6"
>
	<HeaderBrand />
	<HeaderNav class="ml-auto shrink-0" />
</div>
