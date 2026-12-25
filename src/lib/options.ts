export type Options = {
	color?: string;
	fill?: string;
	fillOpacity?: string;
	fillRule?: string;
	height?: number | string;
	replaceColors?: string;
	stroke?: string;
	strokeDasharray?: string;
	strokeDashoffset?: string;
	strokeLinecap?: string;
	strokeLinejoin?: string;
	strokeMiterlimit?: string;
	strokeOpacity?: string;
	strokeWidth?: string;
	symbol?: boolean;
	width?: number | string;
};

/** Options that set an attribute on the root `<svg>`, mapped to the attribute's name */
export const attributeNames = {
	color: 'color',
	fill: 'fill',
	fillOpacity: 'fill-opacity',
	fillRule: 'fill-rule',
	height: 'height',
	stroke: 'stroke',
	strokeDasharray: 'stroke-dasharray',
	strokeDashoffset: 'stroke-dashoffset',
	strokeLinecap: 'stroke-linecap',
	strokeLinejoin: 'stroke-linejoin',
	strokeMiterlimit: 'stroke-miterlimit',
	strokeOpacity: 'stroke-opacity',
	strokeWidth: 'stroke-width',
	width: 'width',
} as const satisfies Partial<Record<keyof Options, string>>;

export const attributeOptions = Object.keys(attributeNames) as Array<keyof typeof attributeNames>;

export function fromSearchParams(searchParams: URLSearchParams) {
	const options: Options = {};

	for (const option of attributeOptions) {
		const value = searchParams.get(attributeNames[option]);
		if (value !== null) options[option] = value;
	}

	const replaceColors = searchParams.get('replace-colors');
	if (replaceColors !== null) options.replaceColors = replaceColors;

	if (searchParams.get('symbol') === 'true') options.symbol = true;

	return options;
}
