import { test, expect } from '@playwright/test';
import path from 'node:path';

for (const tier of ['full', 'mini', 'nano']) {
    test.describe(`this.measure() and this.mutate() (${tier})`, () => {
        test.beforeEach(async ({ page }) => {
            page.errors = [];
            page.on('console', (m) => m.type() !== 'log' && page.errors.push(m.text()));
            await page.setContent('<!doctype html><html><body><div id="a"></div><div id="b"></div></body></html>');
            await page.addScriptTag({ path: path.join(__dirname, `../dist/gia.${tier}.umd.js`) });
            await page.evaluate(() => {
                window.log = [];
                window.make = (id) => gia.createInstance(document.getElementById(id), 'X', class X extends gia.BaseComponent {});
                window.frames = async (n = 2) => {
                    for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
                };
            });
        });

        test('run with the component as this, reads before writes, nested writes in the same frame', async ({ page }) => {
            const result = await page.evaluate(async () => {
                const a = make('a');
                a.mutate(function () { log.push(['write', this === a]); });
                a.measure(function () {
                    log.push(['read', this === a]);
                    this.mutate(() => log.push(['nested write', this === a]));
                });
                await frames(1);
                return log;
            });
            expect(result).toEqual([['read', true], ['write', true], ['nested write', true]]);
            expect(page.errors).toEqual([]);
        });

        test('are skipped after destroy, also when scheduled by a running task or a destroyed component', async ({ page }) => {
            const result = await page.evaluate(async () => {
                const a = make('a');
                const b = make('b');
                a.mutate(() => a.element.classList.add('never'));
                a.measure(() => log.push('a'));
                b.measure(() => {
                    b.mutate(() => log.push('b'));
                    gia.destroyInstance(b.element);
                });
                b.mutate(() => log.push('b'));
                gia.mutate(() => log.push('global'));
                gia.destroyInstance(a.element);
                a.mutate(() => log.push('late'));
                await frames(3);
                return [log, document.getElementById('a').className];
            });
            expect(result).toEqual([['global'], '']);
            expect(page.errors).toEqual([]);
        });

        test('clear() cancels them by task or by function', async ({ page }) => {
            const result = await page.evaluate(async () => {
                const a = make('a');
                const fn = () => log.push('fn');
                const cleared = [gia.clear(a.mutate(() => log.push('task')))];
                a.measure(fn);
                cleared.push(gia.clear(fn));
                await frames();
                return [cleared, log];
            });
            expect(result).toEqual([[true, true], []]);
        });

        test("a component's own measure() method is still bound to the component", async ({ page }) => {
            const bound = await page.evaluate(() => {
                class Own extends gia.BaseComponent {
                    measure() { return this; }
                }
                const own = gia.createInstance(document.getElementById('a'), 'Own', Own);
                const { measure } = own;
                return measure() === own;
            });
            expect(bound).toBe(true);
        });
    });
}

test('data-action reaches an own measure() method, but not the inherited one', async ({ page }) => {
    await page.setContent('<!doctype html><html><body><i id="own" data-action="click->measure"></i><i id="base" data-action="click->measure"></i></body></html>');
    await page.addScriptTag({ path: path.join(__dirname, '../dist/gia.full.umd.js') });
    const result = await page.evaluate(() => {
        const warnings = [];
        console.warn = (m) => warnings.push(m);
        gia.config.set('autoBindActions', true);
        let calls = 0;
        class Own extends gia.BaseComponent {
            measure() { calls++; }
        }
        const own = document.getElementById('own');
        gia.createInstance(own, 'Own', Own);
        gia.createInstance(document.getElementById('base'), 'Base', class Base extends gia.BaseComponent {});
        own.click();
        return [calls, warnings];
    });
    expect(result).toEqual([1, [expect.stringContaining('No method for data-action "click->measure"')]]);
});
