import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fromSVG, fromURL } from '../dist/index.js';

const wide = '<svg viewBox="0 0 48 24"></svg>';
const colored = '<svg fill="none" stroke="red"><path fill="blue"></path></svg>';

const run = (svg, query) => fromSVG(svg, new URLSearchParams(query));

test('height alone scales width by the aspect ratio', () => {
	assert.equal(run(wide, 'height=100'), '<svg viewBox="0 0 48 24" height="100" width="200"></svg>');
});

test('width alone scales height by the aspect ratio', () => {
	assert.equal(run(wide, 'width=100'), '<svg viewBox="0 0 48 24" width="100" height="50"></svg>');
});

test('width and height together are both kept', () => {
	assert.equal(
		run(wide, 'width=10&height=20'),
		'<svg viewBox="0 0 48 24" height="20" width="10"></svg>',
	);
});

test('empty replace-colors removes colors but keeps none', () => {
	assert.equal(run(colored, 'replace-colors='), '<svg fill="none"><path></path></svg>');
});

test('replace-colors swaps colors but keeps none', () => {
	assert.equal(
		run(colored, 'replace-colors=green'),
		'<svg fill="none" stroke="green"><path fill="green"></path></svg>',
	);
});

test('colors are untouched without replace-colors', () => {
	assert.equal(run(colored, ''), colored);
});

test('autofill handles any valid viewBox', () => {
	for (const viewBox of ['0 -960 960 960', '-12 -12 24 24', '0,0,24,24', '0  0 24.5 24.5']) {
		assert.match(run(`<svg viewBox="${viewBox}"></svg>`, 'width=48'), /height="48"/);
	}
});

test('autofill skips a viewBox without a usable size', () => {
	for (const viewBox of ['0 0 0 24', '0 0 24 0', '0 0', 'nonsense']) {
		assert.doesNotMatch(run(`<svg viewBox="${viewBox}"></svg>`, 'width=10'), /height/);
	}
});

test('width and height keep their units', () => {
	assert.match(run(wide, 'width=2em'), /width="2em" height="1em"/);
	assert.match(run(wide, 'width=1.5'), /width="1.5" height="0.75"/);
	assert.equal(run(wide, 'width=100%25'), '<svg viewBox="0 0 48 24" width="100%"></svg>');
});

test('an empty value removes the attribute', () => {
	assert.equal(run('<svg fill="none" width="24"></svg>', 'fill=&width='), '<svg></svg>');
});

test('overrides only apply to the root svg', () => {
	assert.equal(
		run('<svg><svg></svg></svg>', 'fill=red&symbol=true'),
		'<svg fill="red"><symbol id="icon" fill="red"><svg></svg></symbol></svg>',
	);
});

test('symbol carries the presentation attributes', () => {
	assert.equal(
		run(
			'<svg viewBox="0 0 24 24" stroke="red" width="24"></svg>',
			'symbol=true&fill=green&replace-colors=pink&stroke-width=3',
		),
		'<svg viewBox="0 0 24 24" stroke="pink" width="24" fill="green" stroke-width="3"><symbol id="icon" viewBox="0 0 24 24" fill="green" stroke="pink" stroke-width="3"></symbol></svg>',
	);
});

test('input is returned untouched when there is nothing to change', () => {
	for (const input of ['', 'Not Found', '<svg><path></svg>']) {
		assert.equal(run(input, 'unknown=1'), input);
		assert.equal(fromSVG(input), input);
	}
});

test('malformed input throws when it has to be transformed', () => {
	assert.throws(() => run('<svg><path></svg>', 'fill=red'));
});

test('object options ignore undefined values', () => {
	assert.equal(
		fromSVG('<svg fill="none"></svg>', { fill: undefined, width: 0 }),
		'<svg fill="none" width="0"></svg>',
	);
});

test('parameter values are escaped', () => {
	const result = fromSVG('<svg></svg>', { fill: '" onload="alert(1)' });
	assert.doesNotMatch(result, / onload="/);
});

test('the CommonJS build works', () => {
	const require = createRequire(import.meta.url);
	assert.equal(require('../dist/index.cjs').fromSVG(wide, { width: 10 }), run(wide, 'width=10'));
});

test('fromURL transforms a response or passes on its error status', async (t) => {
	t.mock.method(globalThis, 'fetch', async (url) =>
		url === 'ok' ? new Response(wide) : new Response('', { status: 404 }),
	);
	assert.equal(await fromURL('ok', { width: 10 }), run(wide, 'width=10'));
	assert.equal((await fromURL('missing')).status, 404);
});

test('comments are written back verbatim', () => {
	const comment = '<!-- lucide-static v1.0 - <ISC> & more -->';
	assert.equal(
		run(`${comment}<svg>${comment}</svg>`, 'fill=red'),
		`${comment}<svg fill="red">${comment}</svg>`,
	);
});
