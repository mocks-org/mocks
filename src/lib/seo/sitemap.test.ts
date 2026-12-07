import { describe, expect, it } from 'vitest';
import { buildSitemap } from './sitemap';

describe('buildSitemap', () => {
	it('resolves paths against the configured origin', () => {
		const xml = buildSitemap([{ path: '/' }, { path: '/about' }], 'https://example.com');

		expect(xml).toContain('<loc>https://example.com/</loc>');
		expect(xml).toContain('<loc>https://example.com/about</loc>');
	});

	it('deduplicates repeated paths', () => {
		const xml = buildSitemap(
			[{ path: '/' }, { path: '/about' }, { path: '/about' }],
			'https://example.com'
		);

		expect(xml.match(/<loc>/g)).toHaveLength(2);
	});

	it('escapes XML-sensitive characters', () => {
		const xml = buildSitemap([{ path: '/search?q=a&b=1' }], 'https://example.com');

		expect(xml).toContain('q=a&amp;b=1');
	});

	it('adds a per-entry lastmod when one is provided', () => {
		const xml = buildSitemap(
			[
				{ path: '/', lastmod: '2026-12-07' },
				{ path: '/accessibility', lastmod: '2026-12-03' }
			],
			'https://example.com'
		);

		expect(xml).toContain('<loc>https://example.com/</loc>\n\t\t<lastmod>2026-12-07</lastmod>');
		expect(xml).toContain(
			'<loc>https://example.com/accessibility</loc>\n\t\t<lastmod>2026-12-03</lastmod>'
		);
	});

	it('falls back to the site date for entries without one', () => {
		const xml = buildSitemap(
			[{ path: '/', lastmod: '2026-12-07' }, { path: '/about' }],
			'https://example.com',
			'2026-12-04'
		);

		expect(xml.match(/<lastmod>2026-12-07<\/lastmod>/g)).toHaveLength(1);
		expect(xml.match(/<lastmod>2026-12-04<\/lastmod>/g)).toHaveLength(1);
	});

	it('omits lastmod when neither an entry date nor a fallback is provided', () => {
		const xml = buildSitemap([{ path: '/' }, { path: '/about' }], 'https://example.com');

		expect(xml).not.toContain('<lastmod>');
	});
});
