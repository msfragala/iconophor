import type { Element } from 'xast';
import { attributeNames, attributeOptions, type Options } from './options.js';

type Plugin = (element: Element, options: Options) => void;

export const replaceColors: Plugin = ({ attributes }, { replaceColors }) => {
	if (replaceColors === undefined) return;

	for (const name of ['fill', 'stroke']) {
		const color = attributes[name];
		if (!color || color === 'none') continue;
		if (replaceColors) attributes[name] = replaceColors;
		else delete attributes[name];
	}
};

export const overwriteAttributes: Plugin = ({ attributes }, options) => {
	for (const option of attributeOptions) {
		const value = options[option];
		if (value === undefined) continue;
		if (value === '') delete attributes[attributeNames[option]];
		else attributes[attributeNames[option]] = String(value);
	}
};

export const autofillDimensions: Plugin = ({ attributes }, { width, height }) => {
	// Only fill in a missing dimension; explicit width and height are both kept
	if ((width === undefined) === (height === undefined)) return;
	if (!attributes.viewBox) return;

	const ratio = getAspectRatio(attributes.viewBox);
	// A number with an optional absolute or font-relative unit; percentages can't be scaled
	const length = String(width ?? height).match(/^(\d*\.?\d+)(px|pt|pc|in|cm|mm|em|ex|rem|ch)?$/);

	if (!ratio || !length) return;

	const [, size, unit = ''] = length;

	if (width === undefined) {
		attributes.width = `${Number(size) * ratio}${unit}`;
	} else {
		attributes.height = `${Number(size) / ratio}${unit}`;
	}
};

export const convertToSymbol: Plugin = (element, { symbol }) => {
	if (!symbol) return;

	// An external `<use>` only sees the symbol, so it needs its own copy of the presentation
	const inherited = attributeOptions
		.filter((option) => option !== 'width' && option !== 'height')
		.map((option) => attributeNames[option]);

	element.children = [
		{
			type: 'element',
			name: 'symbol',
			attributes: {
				id: 'icon',
				...Object.fromEntries(
					['viewBox', ...inherited].map((name) => [name, element.attributes[name]]),
				),
			},
			children: element.children,
		},
	];
};

function getAspectRatio(viewBox: string) {
	const [, , width, height] = viewBox
		.trim()
		.split(/[\s,]+/)
		.map(Number);
	return width > 0 && height > 0 ? width / height : undefined;
}
