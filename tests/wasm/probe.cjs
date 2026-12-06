// Prints the directory the installed DuckDB-Wasm reads extensions from: a version like v2.0.1 for a build of a release,
// a commit hash for a dev build. It asks for an extension that doesn't exist and reads the path off the request, so
// that the tests follow whatever the package does.
// node probe.cjs <page_port> <repository_port> <request_log>
const fs = require('node:fs');
const {launch} = require('./browser.cjs');

const [pagePort, repositoryPort, logFile] = process.argv.slice(2);
const REQUEST = /^GET \/probe\/([^/\s]+)\/([^/\s]+)\/probe_only\.duckdb_extension\.wasm /m;

(async () => {
    const browser = await launch();
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${pagePort}/`);
    await page.waitForFunction('window.ready === true');
    const version = await page.evaluate(() => window.boot({homeDirectory: '/home/web_user'}));
    await page.evaluate((sql) => window.q(sql), `SET custom_extension_repository = 'http://127.0.0.1:${repositoryPort}/probe'`);
    const load = await page.evaluate((sql) => window.q(sql), 'LOAD probe_only');
    await browser.close();

    let request = null;
    for (let attempt = 0; attempt < 20 && !request; attempt += 1) {
        request = REQUEST.exec(fs.readFileSync(logFile, 'utf8'));
        if (!request) await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (!request) throw new Error(`DuckDB-Wasm ${version} did not ask the repository for an extension: ${JSON.stringify(load)}`);
    if (request[2] !== 'wasm_eh') throw new Error(`DuckDB-Wasm ${version} asks for platform ${request[2]}, the fixtures are wasm_eh builds`);
    console.log(request[1]);
})().catch((error) => {
    console.error(`probe failed: ${error.message}`);
    process.exit(1);
});
