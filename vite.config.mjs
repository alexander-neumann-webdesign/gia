import { execFile } from "child_process";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import { terserPlugin, sharedEsbuildOptions, sharedRollupOptions, UMD_RANK, UMD_STAGING_GLOBAL } from "./vite.shared.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** `npm run dev`: builds the demo again when an example, its styles or its description change. */
const demoPlugin = {
	name: "gia-demo",
	apply: "serve",
	configureServer(server) {
		const sources = /\/(examples|demo\/src)\/|\/demo\/assets\/(css\/.+\.scss|js\/shared\.js)$/;
		let isRunning = false;
		let isOutdated = false;
		const build = () => {
			if (isRunning) return void (isOutdated = true);
			isRunning = true;
			// In a process of its own, because Node.js never loads a module a second time.
			// Vite reloads the pages that have been written.
			execFile(process.execPath, [resolve(__dirname, "scripts/demo.mjs")], (error, output, errorOutput) => {
				if (error) server.config.logger.error(errorOutput || error.message);
				else server.config.logger.info(output.trim());
				isRunning = false;
				if (isOutdated) {
					isOutdated = false;
					build();
				}
			});
		};
		server.watcher.on("all", (event, file) => {
			if (sources.test(file.replaceAll("\\", "/"))) build();
		});
		build();
	},
};

export default defineConfig({
	define: {
		__GIA_MINI__: "false",
		__GIA_NANO__: "false",
	},
	esbuild: sharedEsbuildOptions,
	plugins: [terserPlugin({ umdRank: UMD_RANK.full }), demoPlugin],
	build: {
		target: "es2020",
		lib: {
			entry: resolve(__dirname, "lib/main.js"),
			name: UMD_STAGING_GLOBAL,
			fileName: (format) => `gia.full.${format === "es" ? "mjs" : "umd.js"}`,
		},
		rollupOptions: sharedRollupOptions,
	},
});

