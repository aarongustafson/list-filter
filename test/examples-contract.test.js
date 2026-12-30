import { execFileSync } from 'node:child_process';
import {
	cp,
	mkdir,
	mkdtemp,
	readFile,
	rm,
	symlink,
	writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';
import { getFileInfo } from 'prettier';
import { buildPages } from '../scripts/build-pages.js';

describe('modular examples', () => {
	it('keeps README section links usable without generated heading IDs', async () => {
		const root = await mkdtemp(join(tmpdir(), 'list-filter-links-'));
		try {
			const index = JSON.parse(
				await readFile('examples/index.json', 'utf8'),
			);
			for (const file of new Set([
				'examples',
				'demo',
				'package.json',
				'README.md',
				'LICENSE',
				...index.publicFiles,
			]))
				await cp(file, join(root, file), { recursive: true });
			await writeFile(
				join(root, 'README.md'),
				'# Guide\n\n[Details](#details)\n\n[Demo](demo/index.html)\n\n## Details\n',
			);
			await buildPages({ cwd: root });
			const template = document.createElement('template');
			template.innerHTML = await readFile(
				join(root, '_site/index.html'),
				'utf8',
			);
			const links = [...template.content.querySelectorAll('a')];
			expect(links.map((link) => link.getAttribute('href'))).toEqual([
				'https://github.com/aarongustafson/list-filter/blob/main/README.md#details',
				'demo/index.html',
			]);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});

	it('excludes staged Pages output from Git and source lint scans', async () => {
		const root = await mkdtemp(join(tmpdir(), 'list-filter-site-'));
		try {
			for (const file of ['.gitignore', 'eslint.config.js'])
				await cp(file, join(root, file));
			await writeFile(join(root, 'package.json'), '{"type":"module"}\n');
			await symlink(resolve('node_modules'), join(root, 'node_modules'));
			await mkdir(join(root, '_site'));
			await writeFile(
				join(root, '_site/index.html'),
				'<html><body>Built site</body></html>',
			);
			await writeFile(
				join(root, '_site/list-filter.js'),
				'window.generated = true;\n',
			);
			execFileSync('git', ['init', '--quiet'], { cwd: root });
			const files = ['_site/index.html', '_site/list-filter.js'];
			const ignored = execFileSync('git', ['check-ignore', '--stdin'], {
				cwd: root,
				input: files.join('\n'),
				encoding: 'utf8',
			});
			expect(ignored.trim().split('\n')).toEqual(files);
			const eslint = new ESLint({ cwd: root });
			for (const file of files) {
				expect(
					await getFileInfo(join(root, file), {
						ignorePath: join(root, '.gitignore'),
					}),
				).toMatchObject({ ignored: true });
				expect(await eslint.isPathIgnored(join(root, file))).toBe(true);
			}
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	});

	it('identifies the component and its repository on every generated page', async () => {
		for (const file of ['index.html', 'esm.html', 'unpkg.html']) {
			const template = document.createElement('template');
			template.innerHTML = await readFile(`demo/${file}`, 'utf8');
			expect(template.content.querySelector('h1').textContent).toBe(
				'<list-filter>',
			);
			expect(template.innerHTML).not.toContain('COMPONENT-NAME');
			expect(
				template.content.querySelector('nav a').getAttribute('href'),
			).toBe(
				'https://github.com/aarongustafson/list-filter/blob/main/README.md',
			);
		}
	});

	it('includes the repair handler and setup in the copied recovery example', async () => {
		const template = document.createElement('template');
		template.innerHTML = await readFile('demo/index.html', 'utf8');
		const snippet = template.content.querySelector(
			'#reference-recovery pre code',
		).textContent;
		expect(snippet).toContain("recovery.htmlFor = 'recovery-list'");
		expect(snippet).toContain('mount(document);');
		const catalog = JSON.parse(
			await readFile('examples/catalog.json', 'utf8'),
		);
		expect(
			catalog.examples
				.find(({ id }) => id === 'reference-recovery')
				.sources.map(({ file }) => file),
		).toContain('behavior.js');
	});

	it('regenerates and stages versioned authored and compiled examples', async () => {
		const root = await mkdtemp(join(tmpdir(), 'list-filter-version-'));
		try {
			const pkg = JSON.parse(await readFile('package.json', 'utf8'));
			const index = JSON.parse(
				await readFile('examples/index.json', 'utf8'),
			);
			for (const file of new Set([
				'examples',
				'scripts',
				'demo',
				'package.json',
				'.prettierrc',
				...index.publicFiles,
			]))
				await cp(file, join(root, file), { recursive: true });
			await writeFile(join(root, '.gitignore'), 'node_modules/\n');
			await symlink(resolve('node_modules'), join(root, 'node_modules'));
			const git = (...args) =>
				execFileSync('git', args, { cwd: root, encoding: 'utf8' });
			git('init', '--quiet');
			git('add', '.');
			git(
				'-c',
				'user.name=Test',
				'-c',
				'user.email=test@example.invalid',
				'-c',
				'commit.gpgsign=false',
				'commit',
				'--quiet',
				'-m',
				'Fixture',
			);
			const version = '9.8.7-review.1+fixture';
			await writeFile(
				join(root, 'package.json'),
				JSON.stringify({ ...pkg, version }),
			);
			execFileSync(process.execPath, ['--run', 'version'], {
				cwd: root,
				stdio: 'pipe',
			});
			const registration = await readFile(
				join(root, 'examples/esm-registration/registration.html'),
				'utf8',
			);
			expect(registration).toContain(`list-filter@${version}/`);
			const catalog = JSON.parse(
				await readFile(join(root, 'examples/catalog.json'), 'utf8'),
			);
			expect(catalog.component.version).toBe(version);
			expect(JSON.stringify(catalog)).toContain(
				`list-filter@${version}/`,
			);
			execFileSync(
				process.execPath,
				['scripts/build-examples.js', '--check'],
				{
					cwd: root,
					stdio: 'pipe',
				},
			);
			const staged = git('diff', '--cached', '--name-only')
				.trim()
				.split('\n');
			expect(staged).toEqual(
				expect.arrayContaining([
					'examples/esm-registration/registration.html',
					'examples/catalog.json',
					'demo/esm.html',
				]),
			);
		} finally {
			await rm(root, { recursive: true, force: true });
		}
	}, 15000);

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
