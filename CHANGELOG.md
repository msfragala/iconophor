# iconophor

## 0.2.0

### Minor Changes

- cf9c851: - **Breaking:** Node.js 22.12 or newer is now required.
  - `options` is now optional in `fromSVG` and `fromURL`. With no options, the SVG is returned unchanged.
  - `width` and `height` accept strings with units, such as `2em`.
  - When both `width` and `height` are given, both are kept.
  - Fixed the dimension calculated from the `viewBox` when only one of `width` or `height` is given.
  - An empty value now removes the attribute, including `?replace-colors=`.

### Patch Changes

- 84aad3d: Fixed hyphens in XML comments, such as license headers, being rewritten as `&#x2D;` when an SVG is transformed.
