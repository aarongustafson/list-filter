import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

describe('modular examples', () => {
	it('publishes an example catalog and build contract', async () => {
		const pkg = JSON.parse(await readFile('package.json', 'utf8'));
		const index = JSON.parse(await readFile('examples/index.json', 'utf8'));

		expect(pkg.exports['./examples/catalog.json']).toBe(
			'./examples/catalog.json',
		);
		expect(pkg.scripts['examples:build']).toBe(
			'node scripts/build-examples.js',
		);
		expect(index.schemaVersion).toBe(1);
		expect(index.pages).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ output: 'demo/index.html' }),
				expect.objectContaining({ output: 'demo/esm.html' }),
				expect.objectContaining({ output: 'demo/unpkg.html' }),
			]),
		);
	});
});
