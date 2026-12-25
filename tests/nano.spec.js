const { test, expect } = require('@playwright/test');
const path = require('path');

const dist = (file) => path.join(__dirname, '../dist', file);

async function load(page, bundle) {
    const warnings = [];
    page.on('console', (msg) => { if (msg.type() === 'warning') warnings.push(msg.text()); });
    await page.setContent('<body><div id="host" data-component="Probe"></div></body>');
    await page.addScriptTag({ path: dist(bundle) });
    return warnings;
}

const NOT_IN_NANO = [
    'observeScroll',
    'unobserveScroll',
    'observeWindowResize',
    'unobserveWindowResize',
    'observeResize',
    'unobserveResize',
    'observeIntersection',
    'unobserveIntersection',
    'observeMediaQuery',
    'unobserveMediaQuery',
    'loadScript',
    'loadStyle',
];

test('nano components have no observer and no script loading methods', async ({ page }) => {
    const warnings = await load(page, 'gia.nano.umd.js');
    const result = await page.evaluate((names) => {
        class Probe extends gia.BaseComponent {
            // A component may use the names for its own methods, which are bound like any other
            observeScroll() {
                return this;
            }
        }
        gia.loadComponents({ Probe });
        const probe = gia.getComponentFromElement('host');
        const own = probe.observeScroll;
        return {
            missing: names.filter((name) => !(name in gia.BaseComponent.prototype)),
            ownIsBound: own() === probe,
            // What the nano build keeps
            kept: ['listen', 'delegate', 'on', 'emit', 'channel', 'setState', 'measure', 'mutate'].filter((name) => typeof probe[name] === 'function'),
        };
    }, NOT_IN_NANO);
    expect(result.missing).toEqual(NOT_IN_NANO);
    expect(result.ownIsBound).toBe(true);
    expect(result.kept).toEqual(['listen', 'delegate', 'on', 'emit', 'channel', 'setState', 'measure', 'mutate']);
    expect(warnings).toEqual([]);
});

test('mini and full components have the observer and script loading methods', async ({ page }) => {
    for (const bundle of ['gia.mini.umd.js', 'gia.full.umd.js']) {
        await load(page, bundle);
        const present = await page.evaluate((names) => names.filter((name) => typeof gia.BaseComponent.prototype[name] === 'function'), NOT_IN_NANO);
        expect(present).toEqual(NOT_IN_NANO);
        // Not enumerable, like every method of a class
        expect(await page.evaluate(() => { const keys = []; for (const key in gia.BaseComponent.prototype) keys.push(key); return keys; })).toEqual([]);
    }
});

test('nano reads options from HTML attributes and data-options JSON', async ({ page }) => {
    await page.setContent(`<body>
        <div id="a" data-component="Opts" data-size="3" data-auto-play data-label="007"></div>
        <div id="b" data-component="Opts" data-options='{"size": 9, "label": "json"}'></div>
    </body>`);
    await page.addScriptTag({ path: dist('gia.nano.umd.js') });
    const result = await page.evaluate(() => {
        class Opts extends gia.BaseComponent {
            constructor(el) {
                super(el);
                this.options = { size: 1, autoPlay: false, label: '' };
            }
        }
        gia.loadComponents({ Opts });
        return ['a', 'b'].map((id) => gia.getComponentFromElement(id).options);
    });
    expect(result).toEqual([
        { size: 3, autoPlay: true, label: '007' },
        { size: 9, autoPlay: false, label: 'json' },
    ]);
});
