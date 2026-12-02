/**
 * Theme boundary guard.
 *
 * `src/theme/**` is fork-owned: layout, spacing, type scale and arrangement.
 * Accessibility semantics -- accessible names, roles, focus targets and
 * landmarks, live in `#lib` components instead, so an upstream fix reaches
 * every fork even when the fork has restyled or rearranged the skin.
 *
 * This check fails when a theme file starts carrying those semantics itself.
 * `aria-labelledby` is allowed because it can only point at an id in the same
 * file and cannot encode a contract upstream needs to change.
 *
 * Run: `pnpm theme:check` (also part of `pnpm check`).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkContrast } from './contrast.ts';

const root = process.cwd();
const themeDir = join(root, 'src/theme');

type Rule = { label: string; pattern: RegExp };

const RULES: Rule[] = [
	{ label: 'aria attribute', pattern: /\baria-(?!labelledby)[a-z-]+=/ },
	{ label: 'role attribute', pattern: /\brole=/ },
	{ label: 'tabindex attribute', pattern: /\btabindex=/ },
	{ label: 'landmark element', pattern: /<\/?(?:nav|main|header|footer)\b/i }
];

function* svelteFiles(dir: string): Generator<string> {
	for (const entry of readdirSync(dir)) {
		const full = join(dir, entry);
		if (statSync(full).isDirectory()) {
			yield* svelteFiles(full);
		} else if (entry.endsWith('.svelte')) {
			yield full;
		}
	}
}

if (!existsSync(themeDir)) {
	console.log('theme:check skipped: src/theme does not exist.');
	process.exit(0);
}

let files = 0;
let semantics = 0;

for (const file of svelteFiles(themeDir)) {
	files += 1;
	const lines = readFileSync(file, 'utf8').split('\n');

	for (const [index, line] of lines.entries()) {
		for (const rule of RULES) {
			const match = rule.pattern.exec(line);
			if (!match) continue;

			console.error(`${relative(root, file)}:${index + 1}  ${rule.label} — "${match[0].trim()}"`);
			semantics += 1;
		}
	}
}

const contrast = checkContrast(root);
for (const failure of contrast.failures) {
	console.error(failure);
}

const failures = semantics + contrast.failures.length;

if (failures > 0) {
	const parts = [
		semantics > 0 ? `${semantics} semantic marker(s)` : null,
		contrast.failures.length > 0 ? `${contrast.failures.length} contrast pair(s)` : null
	].filter((part): part is string => part !== null);

	console.error(`\ntheme:check failed: ${parts.join(' and ')} across ${files} theme file(s).`);

	if (semantics > 0) {
		console.error('Move them into a #lib component so accessibility fixes reach every fork.');
		console.error('See docs/fork-your-own.md ("Skin vs core").');
	}

	if (contrast.failures.length > 0) {
		console.error('Change the value in src/theme/tokens.css until the pair meets its minimum.');
		console.error('See docs/accessibility-architecture.md ("The palette check").');
	}

	process.exit(1);
}

console.log(
	`theme:check passed: ${files} theme file(s) carry no aria/role/tabindex/landmark markup.`
);
console.log(
	`theme:check passed: ${contrast.pairs} palette pair(s) meet WCAG 2.2 AA; tightest is ` +
		`${contrast.tightest.label} at ${contrast.tightest.ratio.toFixed(2)}:1 ` +
		`(min ${contrast.tightest.min}:1).`
);
