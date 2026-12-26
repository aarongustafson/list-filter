import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { serveDemo } from './demo-fixture.js';

for (const path of ['define.js', 'list-filter.js']) {
	test(`explains failed ${path} loading while retaining native lists`, async ({
		page,
	}) => {
		await serveDemo(page);
		await page.route(`**/${path}`, (route) => route.abort());
		await page.goto('http://code-demo.test/demo/index.html');
		const status = page.locator('#component-status');
		await expect(status).toBeVisible();
		await expect(status).toHaveAttribute('role', 'status');
		await expect(status).toHaveText(
			'Filter controls could not load. The original lists remain available.',
		);
		await expect(page.locator('#reading > li')).toHaveCount(3);
		await expect(page.locator('#reading')).toBeVisible();
		await expect(page.locator('list-filter input')).toHaveCount(0);
	});
}

test('shows loading guidance until registration succeeds', async ({ page }) => {
	await serveDemo(page);
	let release;
	const loading = new Promise((resolve) => {
		release = resolve;
	});
	await page.route('**/define.js', async (route) => {
		await loading;
		await route.fallback();
	});
	await page.goto('http://code-demo.test/demo/index.html', {
		waitUntil: 'commit',
	});
	try {
		await expect(page.locator('#component-status')).toHaveText(
			'Loading filter controls. The original lists remain available.',
		);
		await expect(page.locator('#component-status')).toBeVisible();
	} finally {
		release();
	}
	await expect(page.locator('#component-status')).toBeHidden();
	await expect(page.locator('#reading')).toBeVisible();
	await expect(
		page.locator('list-filter[for="reading"] input'),
	).toBeVisible();
});

test('explains the native fallback without JavaScript', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	try {
		const page = await context.newPage();
		await serveDemo(page);
		await page.goto('http://code-demo.test/demo/index.html');
		await expect(page.locator('noscript p')).toBeVisible();
		await expect(page.locator('noscript p')).toHaveText(
			'JavaScript is off. Browse the original lists below; no items are filtered.',
		);
		await expect(page.locator('#reading')).toBeVisible();
	} finally {
		await context.close();
	}
});

test('the copied recovery snippet repairs the reference with the keyboard', async ({
	page,
}) => {
	const html = await readFile(
		new URL('../../demo/index.html', import.meta.url),
		'utf8',
	);
	await serveDemo(page, {
		transformHtml: () =>
			'<!doctype html><title>Copied recovery example</title>',
	});
	await page.goto('http://code-demo.test/demo/index.html');
	const snippet = await page.evaluate((source) => {
		const document = new DOMParser().parseFromString(source, 'text/html');
		return document.querySelector('#reference-recovery pre code')
			.textContent;
	}, html);
	await page.setContent(snippet);
	await page.evaluate(async () => {
		await import(new URL('../define.js', location.href).href);
	});
	await expect(page.locator('#repair')).toBeVisible();
	await expect(page.locator('#recovery input')).toHaveCount(0);
	await page.locator('#repair').focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('#recovery')).toHaveAttribute(
		'for',
		'recovery-list',
	);
	await expect(page.locator('#recovery input')).toBeVisible();
	await expect(page.locator('#repair')).toBeFocused();
});
