import { visit } from 'unist-util-visit';
import { fromXml } from 'xast-util-from-xml';
import { toXml } from 'xast-util-to-xml';
import { fromSearchParams, type Options } from './lib/options.js';
import * as plugins from './lib/plugins.js';

export type { Options } from './lib/options.js';
export type { XastNode } from './lib/xast.js';

export function fromSVG(svg: string, options: Options | URLSearchParams = {}) {
	if (options instanceof URLSearchParams) {
		options = fromSearchParams(options);
	}

	// With nothing to change, return the input untouched instead of parsing it
	if (Object.values(options).every((value) => value === undefined || value === false)) {
		return svg;
	}

	const tree = fromXml(svg);

	visit(tree, 'element', (element) => plugins.replaceColors(element, options));

	const root = tree.children.find((node) => node.type === 'element');

	if (root?.name === 'svg') {
		plugins.overwriteAttributes(root, options);
		plugins.autofillDimensions(root, options);
		plugins.convertToSymbol(root, options);
	}

	// `toXml` encodes hyphens in comments, but entities aren't decoded there, so write them
	// back as they were parsed. That's safe: a parsed comment can't contain `-->`
	visit(tree, 'comment', (comment) => {
		Object.assign(comment, { type: 'raw', value: `<!--${comment.value}-->` });
	});

	// The parser never creates `raw` nodes, so this only applies to the comments
	return toXml(tree, { allowDangerousXml: true });
}

export async function fromURL(url: string, options: Options | URLSearchParams = {}) {
	const response = await fetch(url);

	if (!response.ok) {
		return new Response(response.statusText, { status: response.status });
	}

	const text = await response.text();
	return fromSVG(text, options);
}
