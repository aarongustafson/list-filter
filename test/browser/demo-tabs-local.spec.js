import { test, expect } from '@playwright/test';
import { serveDemo } from './demo-fixture.js';

for (const delayedTabs of [false, true]) {
	test(`presentation changes preserve filter ownership, entered values, controls, and focus without updates${delayedTabs ? ' after delayed tabs loading' : ''}`, async ({
		page,
	}) => {
		await serveDemo(page, { tabs: true });
		let releaseTabs;
		if (delayedTabs) {
			const pending = new Promise((resolve) => {
				releaseTabs = resolve;
			});
			await page.route(
				'https://cdn.jsdelivr.net/npm/@aarongustafson/tabbed-interface@3.2.0/define.js',
				async (route) => {
					await pending;
					await route.fallback();
				},
			);
		}
		await page.goto('http://code-demo.test/demo/index.html', {
			waitUntil: 'domcontentloaded',
		});
		const host = page.locator(
			'#combined-filters tabbed-interface[data-demo-tabs]',
		);
		if (!delayedTabs) {
			await expect(host).toHaveAttribute('data-layout', 'tabs');
			await host
				.getByRole('tab', { name: 'Live example', exact: true })
				.click();
		}
		const filter = host.locator('list-filter');
		const input = filter.getByRole('searchbox');
		const categories = filter.getByRole('combobox');
		await input.fill('lemon');
		await categories.selectOption('hot');
		await input.focus();
		await filter.evaluate((element) => {
			const list = document.getElementById(element.htmlFor);
			const nodes = [
				element,
				list,
				...element.querySelectorAll('input, select, button, output'),
			];
			const events = [];
			element.addEventListener('list-filter:change', (event) =>
				events.push(event.detail.reason),
			);
			element.addEventListener('list-filter:error', (event) =>
				events.push(event.detail.code),
			);
			const lifecycle = [];
			for (const callback of ['_cleanup', 'refresh']) {
				const original = element[callback];
				element[callback] = function (...args) {
					lifecycle.push(callback);
					return original.apply(this, args);
				};
			}
			const removals = [];
			const observer = new MutationObserver((records) => {
				for (const record of records)
					for (const node of record.removedNodes)
						if (
							node === element ||
							node.contains(element) ||
							node === list ||
							node.contains(list)
						)
							removals.push(node.nodeName);
			});
			observer.observe(document.querySelector('main'), {
				childList: true,
				subtree: true,
			});
			window.filterDemoState = {
				nodes,
				events,
				lifecycle,
				observer,
				removals,
			};
		});
		if (delayedTabs) {
			releaseTabs();
			await expect(host).toHaveAttribute('data-layout', 'tabs');
			await expect(input).toBeFocused();
			await expect(input).toHaveValue('lemon');
			await expect(categories).toHaveValue('hot');
		}
		for (const presentation of ['linear', 'tabs', 'linear', 'tabs']) {
			await host.evaluate((element, value) => {
				element.presentation = value;
			}, presentation);
			await expect(host).toHaveAttribute('data-layout', presentation);
			await expect(input).toBeFocused();
			await expect(input).toHaveValue('lemon');
			await expect(categories).toHaveValue('hot');
			await expect(filter.locator('output')).toHaveText('1 item');
		}
		const toggle = page.locator('#demo-tabs-controls button');
		await toggle.focus();
		await toggle.press('Enter');
		await expect(host).toHaveAttribute('data-layout', 'linear');
		await expect(toggle).toBeFocused();
		await toggle.press('Enter');
		await expect(host).toHaveAttribute('data-layout', 'tabs');
		await expect(toggle).toBeFocused();
		await expect(input).toHaveValue('lemon');
		await expect(categories).toHaveValue('hot');
		expect(
			await filter.evaluate((element) => {
				const state = window.filterDemoState;
				state.observer.disconnect();
				const current = [
					element,
					document.getElementById(element.htmlFor),
					...element.querySelectorAll(
						'input, select, button, output',
					),
				];
				return {
					sameNodes:
						current.length === state.nodes.length &&
						current.every(
							(node, index) => node === state.nodes[index],
						),
					events: state.events,
					lifecycle: state.lifecycle,
					removals: state.removals,
					visibleItems: [
						...document.getElementById(element.htmlFor).children,
					]
						.filter((item) => !item.hidden)
						.map((item) => item.textContent),
				};
			}),
		).toEqual({
			sameNodes: true,
			events: [],
			lifecycle: [],
			removals: [],
			visibleItems: ['Lemon tea'],
		});
	});
}
