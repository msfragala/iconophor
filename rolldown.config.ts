import { defineConfig } from 'rolldown';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
	input: 'src/index.ts',
	platform: 'browser',
	// Dependencies are installed alongside the package, so don't bundle them
	external: Object.keys(pkg.dependencies),
	output: [
		{ file: 'dist/index.js', format: 'esm', minify: true },
		{ file: 'dist/index.cjs', format: 'cjs', minify: true },
	],
});
