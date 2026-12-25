# Iconophor

Iconophor transforms SVGs using URL search parameters, so you can build icon library endpoints where each request resizes or restyles the icon.

```
GET /icons/camera?width=48&stroke=%23f00
```

```xml
<!-- Source icon -->
<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor">…</svg>

<!-- Response -->
<svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="#f00">…</svg>
```

## Installation

```sh
pnpm add iconophor
```

Requires Node.js 22.12 or newer. Works with both `import` and `require`, and ships TypeScript types.

## Usage

Pass the SVG markup and the request’s search parameters to `fromSVG`. This Next.js route serves icons from [Lucide](https://lucide.dev):

```ts
// app/icons/[icon]/route.ts
import { fromSVG } from 'iconophor';

export async function GET(request: Request, context: RouteContext<'/icons/[icon]'>) {
	const { icon } = await context.params;

	// The name ends up in a URL, so only accept the characters icon names use
	if (!/^[a-z0-9-]+$/.test(icon)) {
		return new Response(null, { status: 404 });
	}

	const response = await fetch(`https://unpkg.com/lucide-static/icons/${icon}.svg`);

	if (!response.ok) {
		return new Response(null, { status: response.status });
	}

	const { searchParams } = new URL(request.url);
	const svg = fromSVG(await response.text(), searchParams);

	return new Response(svg, {
		headers: {
			'Cache-Control': 'public, max-age=3600, s-maxage=86400',
			'Content-Type': 'image/svg+xml; charset=utf-8',
		},
	});
}
```

The handler uses the standard `Request` and `Response` objects, so the same approach works in any framework or runtime that provides them.

Iconophor does not sanitize SVGs. Scripts and event handlers in the source are passed through, so only serve icons from sources you trust.

## Search parameters

| Parameter           | Effect                                                                               |
| ------------------- | ------------------------------------------------------------------------------------ |
| `width`, `height`   | Resizes the icon. Give only one and the other is calculated from the `viewBox`       |
| `replace-colors`    | Replaces every `fill` and `stroke` attribute in the icon, except those set to `none` |
| `symbol=true`       | Wraps the icon in a `<symbol>` for use with `<use>` ([see below](#symbols))          |
| `color`             | Sets `color` on the root `<svg>`                                                     |
| `fill`              | Sets `fill` on the root `<svg>`                                                      |
| `fill-opacity`      | Sets `fill-opacity` on the root `<svg>`                                              |
| `fill-rule`         | Sets `fill-rule` on the root `<svg>`                                                 |
| `stroke`            | Sets `stroke` on the root `<svg>`                                                    |
| `stroke-dasharray`  | Sets `stroke-dasharray` on the root `<svg>`                                          |
| `stroke-dashoffset` | Sets `stroke-dashoffset` on the root `<svg>`                                         |
| `stroke-linecap`    | Sets `stroke-linecap` on the root `<svg>`                                            |
| `stroke-linejoin`   | Sets `stroke-linejoin` on the root `<svg>`                                           |
| `stroke-miterlimit` | Sets `stroke-miterlimit` on the root `<svg>`                                         |
| `stroke-opacity`    | Sets `stroke-opacity` on the root `<svg>`                                            |
| `stroke-width`      | Sets `stroke-width` on the root `<svg>`                                              |

- An empty value removes the attribute. `?fill=` drops `fill` from the root, and `?replace-colors=` strips colors from the whole icon.
- Parameters that set an attribute on the root don’t affect children that set their own. To recolor those, use `replace-colors`, for example `?replace-colors=currentColor`.
- `replace-colors` does not change colors set in `style` attributes or `<style>` elements.
- Encode `#` in hex colors as `%23`.

### Symbols

With `symbol=true`, the icon’s contents are wrapped in `<symbol id="icon">`, so a page can reference it as an external file and style it with CSS:

```html
<svg width="24" height="24">
	<use href="/icons/camera?symbol=true#icon" />
</svg>
```

## API

### `fromSVG(svg, options?)`

Transforms SVG markup and returns it as a string. `options` is either a `URLSearchParams` or a plain object with camel-cased keys:

```ts
import { fromSVG, type Options } from 'iconophor';

const options: Options = { replaceColors: 'currentColor', width: 24, symbol: true };
const result = fromSVG(svg, options);
```

If there is nothing to change, the input is returned as is, without being parsed. Otherwise, invalid XML throws.

### `fromURL(url, options?)`

Fetches an SVG and transforms it like `fromSVG`. Resolves to a string on success. If the request fails, it resolves to a `Response` with the same error status, so check which one you got:

```ts
import { fromURL } from 'iconophor';

const result = await fromURL(url, searchParams);

if (result instanceof Response) return result;

return new Response(result, { headers: { 'Content-Type': 'image/svg+xml' } });
```

## Releasing

Releases are automated with [Changesets](https://changesets.dev).

1. In a pull request with a user-facing change, run `pnpm changeset`, pick the bump type, and commit the generated file.
2. Once it merges to `main`, the release workflow opens (or updates) a "Version Packages" pull request with the new version and changelog.
3. Merging that pull request stages the version on npm, pushes a git tag, and creates a GitHub release.
4. A maintainer approves the staged version on npmjs.com (Staged Packages tab, or `npm stage approve <stage-id>`) with 2FA. It isn’t installable until then. If you reject it, delete the tag and GitHub release by hand.
