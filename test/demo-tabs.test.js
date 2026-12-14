import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';

it('keeps each filter and its native fallback list inside permanent authored live panels', async () => {
	const pages = JSON.parse(await readFile('demo/pages.json', 'utf8'));
	for (const [file, kind] of Object.entries(pages)) {
		if (kind !== 'full') continue;
		const template = document.createElement('template');
		template.innerHTML = await readFile(`demo/${file}`, 'utf8');
		for (const pair of template.content.querySelectorAll(
			'.code-demo-pair',
		)) {
			const host = pair.querySelector(
				':scope > tabbed-interface[data-demo-tabs][presentation="linear"]',
			);
			expect(host, file).not.toBeNull();
			const live = host.querySelector(':scope > .demo');
			expect(live.querySelector('list-filter'), file).not.toBeNull();
			expect(live.querySelector('ol, ul, dl'), file).not.toBeNull();
			expect(
				host.querySelector(':scope > micro-lighter'),
				file,
			).not.toBeNull();
		}
	}
});
