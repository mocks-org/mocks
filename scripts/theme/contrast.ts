/**
 * Palette contrast guard.
 *
 * `src/theme/tokens.css` holds the values and `src/routes/layout.css` maps them
 * into Tailwind utilities (`--color-on-surface: var(--light-800, …)`). This
 * check follows that mapping and measures the pairs the UI actually composes,
 * so a fork cannot ship a palette whose text or focus indicator falls below
 * WCAG 2.2 AA.
 *
 * Text pairs use SC 1.4.3 (4.5:1). Non-text pairs use SC 1.4.11 and the focus
 * appearance requirements (3:1).
 *
 * Run: `pnpm theme:check` (also part of `pnpm check`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const TEXT_MIN = 4.5;
const UI_MIN = 3;

const TOKENS = 'src/theme/tokens.css';
const UTILITIES = 'src/routes/layout.css';

type Linear = [number, number, number];

type Pair = {
	/** Foreground token, as declared in `layout.css`. */
	fg: string;
	/** Background token, declared in `layout.css` or `tokens.css`. */
	bg: string;
	/** Minimum contrast ratio, from the WCAG success criterion named in `label`. */
	min: number;
	/** Where the pair appears, in words. */
	label: string;
};

/**
 * Every pair the components compose. Add an entry when a new semantic token
 * pairs two colours that did not meet before; do not add decorative borders,
 * which SC 1.4.11 does not cover.
 *
 * A token pair may appear twice with different minimums, for example accent
 * text at 4.5:1 and the focus ring drawn in the same colour at 3:1. Only the
 * strictest entry is measured, so a failure is reported once.
 */
const PAIRS: Pair[] = [
	{ fg: '--color-on-surface', bg: '--color-surface', min: TEXT_MIN, label: 'body text (1.4.3)' },
	{
		fg: '--color-on-surface',
		bg: '--color-surface-accent',
		min: TEXT_MIN,
		label: 'body text on a raised card (1.4.3)'
	},
	{
		fg: '--color-on-surface',
		bg: '--color-light',
		min: TEXT_MIN,
		label: 'body text on white (1.4.3)'
	},
	{
		fg: '--color-on-surface-muted',
		bg: '--color-surface',
		min: TEXT_MIN,
		label: 'muted text and borders (1.4.3)'
	},
	{
		fg: '--color-on-surface-muted',
		bg: '--color-surface-accent',
		min: TEXT_MIN,
		label: 'muted text on a raised card (1.4.3)'
	},
	{
		fg: '--color-on-surface-muted',
		bg: '--color-light',
		min: TEXT_MIN,
		label: 'muted text on white (1.4.3)'
	},
	{
		fg: '--color-on-primary',
		bg: '--color-primary',
		min: TEXT_MIN,
		label: 'primary button label (1.4.3)'
	},
	{
		fg: '--color-on-primary',
		bg: '--color-primary-muted',
		min: TEXT_MIN,
		label: 'primary button label on hover (1.4.3)'
	},
	{
		fg: '--color-primary-accent',
		bg: '--color-surface',
		min: TEXT_MIN,
		label: 'accent text, links, warnings and the focus ring (1.4.3)'
	},
	{
		fg: '--color-primary-accent',
		bg: '--color-light',
		min: TEXT_MIN,
		label: 'accent text and the focus ring on white (1.4.3)'
	},
	{
		fg: '--color-on-correct-surface',
		bg: '--color-correct-surface',
		min: TEXT_MIN,
		label: 'correct-answer feedback (1.4.3)'
	},
	{
		fg: '--color-on-wrong-surface',
		bg: '--color-wrong-surface',
		min: TEXT_MIN,
		label: 'wrong-answer feedback (1.4.3)'
	},
	{ fg: '--light-100', bg: '--dark-100', min: TEXT_MIN, label: 'code block text (1.4.3)' },
	{
		fg: '--color-on-surface-muted',
		bg: '--color-light',
		min: UI_MIN,
		label: 'card and input borders (1.4.11)'
	},
	{
		fg: '--color-primary-accent',
		bg: '--color-surface',
		min: UI_MIN,
		label: 'focus ring on the page (2.4.11)'
	},
	{
		fg: '--color-primary-accent',
		bg: '--color-light',
		min: UI_MIN,
		label: 'focus ring on white (2.4.11)'
	}
];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function srgbToLinear(channel: number): number {
	return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

/** oklch -> linear sRGB. Both are gamma-decoded, so the result feeds luminance directly. */
function oklchToLinear(lightness: number, chroma: number, hue: number): Linear {
	const radians = (hue * Math.PI) / 180;
	const a = chroma * Math.cos(radians);
	const b = chroma * Math.sin(radians);

	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

	return [
		clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
		clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
		clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
	];
}

function parseColor(value: string): Linear | null {
	const input = value.trim().toLowerCase();

	if (input.startsWith('#')) {
		const hex = input.slice(1);
		const doubled = hex
			.split('')
			.map((character) => character + character)
			.join('');
		const full = hex.length === 3 || hex.length === 4 ? doubled : hex;
		if (full.length !== 6 && full.length !== 8) return null;

		const channels = [0, 2, 4].map((index) =>
			srgbToLinear(Number.parseInt(full.slice(index, index + 2), 16) / 255)
		);
		return channels.every(Number.isFinite) ? (channels as Linear) : null;
	}

	if (input.startsWith('oklch(')) {
		const body = input.slice('oklch('.length, -1).split('/')[0];
		const [lightness, chroma, hue] = body
			.split(/[\s,]+/)
			.filter(Boolean)
			.map(Number);
		if (![lightness, chroma, hue].every(Number.isFinite)) return null;
		// A bare `oklch(1 0 0)` is 1.0; `oklch(100% 0 0)` is the same colour.
		return oklchToLinear(lightness > 1 ? lightness / 100 : lightness, chroma, hue);
	}

	if (input.startsWith('rgb(')) {
		const body = input.slice('rgb('.length, -1).split('/')[0];
		const parts = body.split(/[\s,]+/).filter(Boolean);
		if (parts.length < 3) return null;

		const channels = parts
			.slice(0, 3)
			.map((part) =>
				srgbToLinear(part.endsWith('%') ? Number(part.slice(0, -1)) / 100 : Number(part) / 255)
			);
		return channels.every(Number.isFinite) ? (channels as Linear) : null;
	}

	return null;
}

function luminance([red, green, blue]: Linear): number {
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: Linear, background: Linear): number {
	const a = luminance(foreground);
	const b = luminance(background);
	const [high, low] = a > b ? [a, b] : [b, a];
	return (high + 0.05) / (low + 0.05);
}

/** Collect every custom property declaration, comments removed. */
function readDeclarations(css: string): Map<string, string> {
	const declarations = new Map<string, string>();
	const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');

	for (const match of withoutComments.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)) {
		declarations.set(match[1], match[2].trim());
	}

	return declarations;
}

/**
 * Follow `var(--name, fallback)` until a literal value appears. The fallback is
 * used when the referenced token is not declared, which is how the utilities
 * behave in the browser.
 */
function resolve(
	name: string,
	maps: Map<string, string>[],
	seen = new Set<string>()
): string | null {
	if (seen.has(name)) return null;
	seen.add(name);

	for (const map of maps) {
		const raw = map.get(name);
		if (raw === undefined) continue;

		const reference = raw.match(/^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]+?))?\s*\)$/);
		if (!reference) return raw;

		const resolved = resolve(reference[1], maps, seen);
		if (resolved) return resolved;
		return reference[2]?.trim() ?? null;
	}

	return null;
}

export type ContrastReport = {
	/** Human-readable failures, one per line. */
	failures: string[];
	/** Number of pairs measured. */
	pairs: number;
	/** Pair with the smallest margin above its minimum, for the pass message. */
	tightest: { label: string; ratio: number; min: number };
};

export function checkContrast(root: string): ContrastReport {
	const tokensPath = join(root, TOKENS);
	const utilitiesPath = join(root, UTILITIES);

	let tokens: Map<string, string>;
	let utilities: Map<string, string>;

	try {
		utilities = readDeclarations(readFileSync(utilitiesPath, 'utf8'));
		tokens = readDeclarations(readFileSync(tokensPath, 'utf8'));
	} catch (error) {
		return {
			failures: [
				`theme:check could not read ${TOKENS} or ${UTILITIES}: ${(error as Error).message}`
			],
			pairs: 0,
			tightest: { label: 'none', ratio: 0, min: TEXT_MIN }
		};
	}

	const maps = [utilities, tokens];
	const failures: string[] = [];
	const measured: { label: string; ratio: number; min: number }[] = [];

	// A token pair can be listed for both text and non-text contrast. Measure
	// the strictest entry only, so one bad colour produces one failure.
	const strictest = new Map<string, number>();
	for (const pair of PAIRS) {
		const key = `${pair.fg}|${pair.bg}`;
		strictest.set(key, Math.max(strictest.get(key) ?? 0, pair.min));
	}

	for (const pair of PAIRS) {
		if (pair.min !== strictest.get(`${pair.fg}|${pair.bg}`)) continue;

		const foreground = resolve(pair.fg, maps);
		const background = resolve(pair.bg, maps);

		const missing = [
			foreground === null ? pair.fg : null,
			background === null ? pair.bg : null
		].filter((name): name is string => name !== null);

		if (missing.length > 0) {
			failures.push(
				`${TOKENS}  ${pair.label}\n    unresolved token(s): ${missing.join(', ')}. ` +
					'Declare the value, or point the utility at a token that exists.'
			);
			continue;
		}

		const fg = parseColor(foreground as string);
		const bg = parseColor(background as string);

		if (!fg || !bg) {
			const unreadable = [
				!fg ? `${pair.fg} = ${foreground}` : null,
				!bg ? `${pair.bg} = ${background}` : null
			].filter((entry): entry is string => entry !== null);

			failures.push(
				`${TOKENS}  ${pair.label}\n    cannot measure ${unreadable.join(' and ')}. ` +
					'Use hex, rgb() or oklch().'
			);
			continue;
		}

		const ratio = contrastRatio(fg, bg);
		measured.push({ label: pair.label, ratio, min: pair.min });

		if (ratio + 0.005 < pair.min) {
			const criterion = pair.min === TEXT_MIN ? '1.4.3 Contrast (Minimum)' : '1.4.11 / 2.4.11';
			failures.push(
				`${TOKENS}  ${pair.label}\n    ${pair.fg} on ${pair.bg} is ${ratio.toFixed(2)}:1, ` +
					`needs ${pair.min}:1 (WCAG 2.2 SC ${criterion}).`
			);
		}
	}

	const tightest = measured.reduce(
		(best, current) => (current.ratio - current.min < best.ratio - best.min ? current : best),
		measured[0] ?? { label: 'none', ratio: 0, min: TEXT_MIN }
	);

	return { failures, pairs: measured.length, tightest };
}
