import { test, expect } from '@playwright/test';
import path from 'node:path';

const open = async (page, tier, body = '<div id="el" data-component="Thing"></div>') => {
    const messages = [];
    page.on('console', (m) => messages.push(m.text()));
    await page.setContent(`<!doctype html><html><body>${body}</body></html>`);
    await page.addScriptTag({ path: path.join(__dirname, `../dist/gia.${tier}.umd.js`) });
    return messages;
};

for (const tier of ['full', 'mini', 'nano']) {
    test.describe(`loadComponents() problems are reported (${tier})`, () => {
        test('a loader that throws is reported with its own error', async ({ page }) => {
            const messages = await open(page, tier);
            await page.evaluate(() => gia.loadComponents({ Thing: () => { throw new Error('the real cause'); } }));
            expect(messages).toHaveLength(1);
            expect(messages[0]).toContain('Failed to create component "Thing"');
            expect(messages[0]).toContain('the real cause');
        });

        test('a function that returns the class works in a registry that cannot be written to', async ({ page }) => {
            const messages = await open(page, tier, '<div data-component="Thing"></div><div data-component="Other"></div>');
            const mounted = await page.evaluate(() => {
                const mounted = [];
                class Thing extends gia.BaseComponent { mount() { mounted.push('Thing'); } }
                class Other extends gia.BaseComponent { mount() { mounted.push('Other'); } }
                gia.loadComponents(Object.freeze({ Thing: () => Thing, Other }));
                return mounted;
            });
            expect(mounted).toEqual(['Thing', 'Other']);
            expect(messages).toEqual([]);
        });

        test('loadComponents(null) does not mount the rest of the page', async ({ page }) => {
            const messages = await open(page, tier);
            const mounted = await page.evaluate(() => {
                gia.register(class extends gia.BaseComponent {}, { name: 'Thing' });
                const isMounted = () => !!gia.getComponentFromElement(document.querySelector('#el'));
                gia.loadComponents(document.querySelector('#missing'));
                const afterNull = isMounted();
                gia.loadComponents(null, document.body); // null registry with a container: the global one
                return [afterNull, isMounted()];
            });
            expect(mounted).toEqual([false, true]);
            expect(messages).toEqual([expect.stringContaining('loadComponents(null)')]);
        });
    });
}

for (const tier of ['mini', 'nano']) {
    test(`${tier} says that lazy import() loaders need the full build`, async ({ page }) => {
        const messages = await open(page, tier);
        await page.evaluate(() => gia.loadComponents({ Thing: () => Promise.resolve({}) }));
        expect(messages).toEqual([expect.stringContaining('"Thing" is a lazy loader, which needs the full build')]);
    });
}

test('full reports a lazy loader that returns no component class', async ({ page }) => {
    const messages = await open(page, 'full');
    await page.evaluate(async () => {
        gia.loadComponents({ Thing: () => Promise.resolve({ Other: 1 }) });
        await new Promise((r) => setTimeout(r, 0));
    });
    expect(messages).toEqual([expect.stringContaining('Lazy loader "Thing" returned no component')]);
});

test('full mounts lazy loaders of a module namespace (import * as components)', async ({ page }) => {
    const messages = await open(page, 'full', '<div data-component="Thing"></div><div data-component="Thing"></div>');
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const mounts = await page.evaluate(async () => {
        let mounts = 0;
        window.Loaded = class extends gia.BaseComponent { mount() { mounts++; } };
        const code = 'export const Thing = () => Promise.resolve({ default: window.Loaded });';
        gia.loadComponents(await import(`data:text/javascript,${encodeURIComponent(code)}`));
        await new Promise((r) => setTimeout(r, 0));
        return mounts;
    });
    expect(mounts).toBe(2);
    expect(errors).toEqual([]);
    expect(messages).toEqual([]);
});

test('full keeps the class a lazy loader returned, so it loads once', async ({ page }) => {
    await open(page, 'full');
    const [loads, isClass] = await page.evaluate(async () => {
        let loads = 0;
        class Thing extends gia.BaseComponent {}
        const registry = { Thing: () => { loads++; return Promise.resolve({ default: Thing }); } };
        gia.loadComponents(registry);
        await new Promise((r) => setTimeout(r, 0));
        gia.removeComponents();
        gia.loadComponents(registry);
        return [loads, registry.Thing === Thing];
    });
    expect(loads).toBe(1);
    expect(isClass).toBe(true);
});
