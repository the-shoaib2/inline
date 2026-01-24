const esbuild = require("esbuild");
const path = require("path");

const production = process.argv.includes("--production");
const watch = process.argv.includes("--watch");

/**
 * @type {import('esbuild').Plugin}
 */
const pathAliasPlugin = {
    name: "path-alias",
    setup(build) {
        const fs = require("fs");
        const pathAliases = {
            "@inline/language/": path.resolve(__dirname, "../features/language/src/"),
            "@inline/completion/": path.resolve(__dirname, "../features/completion/src/"),
            "@inline/context/": path.resolve(__dirname, "../features/context/src/"),
            "@inline/storage/": path.resolve(__dirname, "../features/storage/src/"),
            "@inline/shared/platform/": path.resolve(__dirname, "../shared/src/platform/"),
            "@inline/shared/network/": path.resolve(__dirname, "../shared/src/network/"),
            "@inline/events/": path.resolve(__dirname, "../features/events/src/"),
            "@inline/language": path.resolve(__dirname, "../features/language/src/"),
            "@inline/completion": path.resolve(__dirname, "../features/completion/src/"),
            "@inline/context": path.resolve(__dirname, "../features/context/src/"),
            "@inline/storage": path.resolve(__dirname, "../features/storage/src/"),
            "@inline/intelligence": path.resolve(__dirname, "../features/intelligence/src/"),
            "@inline/events": path.resolve(__dirname, "../features/events/src/"),
            "@inline/ui": path.resolve(__dirname, "../features/ui/src/"),
        };

        // Handle both shorthand and full package names
        build.onResolve({ filter: /^@(language|completion|context|storage|platform|network|inline|events)/ }, (args) => {
            for (const [alias, aliasPath] of Object.entries(pathAliases)) {
                if (args.path === alias || args.path.startsWith(alias)) {
                    const relativePath = args.path === alias ? "" : args.path.substring(alias.length);
                    let resolvedPath = path.join(aliasPath, relativePath);

                    // Check if the path exists as-is (might be a file)
                    if (fs.existsSync(resolvedPath)) {
                        const stats = fs.statSync(resolvedPath);
                        if (stats.isFile()) {
                            return { path: resolvedPath };
                        }
                    }

                    // Try adding .ts extension
                    if (fs.existsSync(resolvedPath + ".ts")) {
                        return { path: resolvedPath + ".ts" };
                    }

                    // Try adding .tsx extension
                    if (fs.existsSync(resolvedPath + ".tsx")) {
                        return { path: resolvedPath + ".tsx" };
                    }

                    // Try index files
                    if (fs.existsSync(path.join(resolvedPath, "index.ts"))) {
                        return { path: path.join(resolvedPath, "index.ts") };
                    }

                    if (fs.existsSync(path.join(resolvedPath, "index.tsx"))) {
                        return { path: path.join(resolvedPath, "index.tsx") };
                    }

                    // If nothing found, return the path as-is and let esbuild handle the error
                    return { path: resolvedPath };
                }
            }
        });
    },
};

/**
 * @type {import('esbuild').Plugin}
 */
const nativeNodePlugin = {
    name: "native-node",
    setup(build) {
        // Mark .node files as external (don't try to bundle them)
        build.onResolve({ filter: /\.node$/ }, (args) => {
            return { path: args.path, external: true };
        });
    },
};

/**
 * @type {import('esbuild').Plugin}
 */
const esbuildProblemMatcherPlugin = {
    name: "esbuild-problem-matcher",
    setup(build) {
        build.onStart(() => {
            console.log("[watch] build started");
        });
        build.onEnd((result) => {
            result.errors.forEach(({ text, location }) => {
                console.error(`✘ [ERROR] ${text}`);
                console.error(`    ${location.file}:${location.line}:${location.column}`);
            });
            console.log("[watch] build finished");
        });
    },
};

async function main() {
    const ctx = await esbuild.context({
        entryPoints: ["src/activation/extension.ts"],
        bundle: true,
        format: "cjs",
        minify: production,
        sourcemap: !production,
        sourcesContent: false,
        platform: "node",
        outfile: "dist/extension.js",
        external: [
            "vscode",
            "@inline/native-rust",
            "@inline/native-cpp",
            "@inline/accelerator",
            "@inline/analyzer",
            "node-llama-cpp",
            "web-tree-sitter",
            "tar"
        ],
        logLevel: "silent",
        plugins: [
            pathAliasPlugin,
            nativeNodePlugin,
            /* add to the end of plugins array */
            esbuildProblemMatcherPlugin,
        ],
        alias: {
            'punycode': require.resolve('punycode/'),
        },
        banner: {
            js: `
// Suppress DEP0040 (punycode) warning from external dependencies
(function() {
    const originalEmitWarning = process.emitWarning;
    process.emitWarning = function(warning, type, code, ...args) {
        if (code === 'DEP0040') return;
        if (type === 'DeprecationWarning' && warning.toString().includes('punycode')) return;
        return originalEmitWarning.apply(this, arguments);
    };
})();
`,
        },
        tsconfig: "./tsconfig.json",
    });

    if (watch) {
        await ctx.watch();
    } else {
        await ctx.rebuild();
        await ctx.dispose();
    }

    // Copy Webview assets after build
    try {
        const fs = require('fs');
        const webviewDist = path.resolve(__dirname, '../webview/dist');
        const extensionMedia = path.resolve(__dirname, 'media/webview');

        if (fs.existsSync(webviewDist)) {
            console.log('[build] Copying webview assets...');
            // Ensure target directory exists
            if (!fs.existsSync(extensionMedia)) {
                fs.mkdirSync(extensionMedia, { recursive: true });
            }

            // Copy contents
            fs.cpSync(webviewDist, extensionMedia, { recursive: true });
            console.log('[build] Webview assets copied successfully');
        } else {
            console.warn('[build] Warning: packages/webview/dist not found. Webview UI may be missing.');
        }
    } catch (err) {
        console.error('[build] Failed to copy webview assets:', err);
    }
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
