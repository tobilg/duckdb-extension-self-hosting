// Starts the headless Chrome that the probe and the driver share.
const fs = require('node:fs');
const puppeteer = require('puppeteer-core');

function findChrome() {
    const candidates = [
        process.env.CHROME_BIN,
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
    ];
    const found = candidates.find((candidate) => candidate && fs.existsSync(candidate));
    if (!found) throw new Error('Chrome not found, set CHROME_BIN');
    return found;
}

exports.launch = () => puppeteer.launch({
    headless: true,
    executablePath: findChrome(),
    args: ['--no-first-run', '--no-default-browser-check', ...(process.env.CI ? ['--no-sandbox'] : [])],
});
