import { test, expect } from '@playwright/test';
import path from 'node:path';

// Shared observers with the browser's own ResizeObserver / IntersectionObserver
for (const tier of ['full', 'mini']) {
    test.describe(`shared observers in a real browser (${tier})`, () => {
        test.beforeEach(async ({ page }) => {
            await page.setContent('<!doctype html><html><body><div id="box" style="width:50px;height:50px"></div><i id="a"></i><i id="b"></i></body></html>');
            await page.addScriptTag({ path: path.join(__dirname, `../dist/gia.${tier}.umd.js`) });
            await page.evaluate(() => {
                window.$ = (sel) => document.querySelector(sel);
                window.wait = (ms = 80) => new Promise((r) => setTimeout(r, ms));
                window.make = (sel) => window.gia.createInstance(window.$(sel), 'X', class X extends window.gia.BaseComponent {});
                window.log = [];
            });
        });

        for (const method of ['observeResize', 'observeIntersection']) {
            test(`${method}: a component that joins later still gets its first call`, async ({ page }) => {
                const log = await page.evaluate(async (method) => {
                    const a = make('#a');
                    const b = make('#b');
                    a[method]($('#box'), ([entry]) => log.push(['a', entry.target.id]));
                    await wait();
                    b[method]($('#box'), ([entry]) => log.push(['b', entry.target.id]));
                    await wait();
                    return log;
                }, method);
                expect(log).toEqual([['a', 'box'], ['b', 'box']]);
            });

            test(`${method}: components that start in the same frame get one call each`, async ({ page }) => {
                const log = await page.evaluate(async (method) => {
                    make('#a')[method]($('#box'), () => log.push('a'));
                    make('#b')[method]($('#box'), () => log.push('b'));
                    await wait();
                    return log;
                }, method);
                expect(log).toEqual(['a', 'b']);
            });

            test(`${method}: a late callback removed before its first call never runs`, async ({ page }) => {
                const log = await page.evaluate(async (method) => {
                    const b = make('#b');
                    make('#a')[method]($('#box'), () => log.push('a'));
                    await wait();
                    const cb = () => log.push('b');
                    b[method]($('#box'), cb);
                    b[method === 'observeResize' ? 'unobserveResize' : 'unobserveIntersection']($('#box'), cb);
                    b[method]($('#box'), () => log.push('b2'));
                    gia.destroyInstance($('#b'));
                    await wait();
                    return log;
                }, method);
                expect(log).toEqual(['a']);
            });
        }

        test('observeResize: joining while the element is hidden gives one call when it is shown', async ({ page }) => {
            const log = await page.evaluate(async () => {
                const box = $('#box');
                make('#a').observeResize(box, () => {});
                await wait();
                box.style.display = 'none';
                await wait();
                make('#b').observeResize(box, ([entry]) => log.push(entry.contentRect.width));
                await wait();
                box.style.display = '';
                await wait();
                return log;
            });
            expect(log).toEqual([50]);
        });

        test('observeIntersection: a late callback gets the current position, and once still stops after it', async ({ page }) => {
            const log = await page.evaluate(async () => {
                const box = $('#box');
                document.body.style.height = '5000px';
                box.style.cssText += ';position:absolute;top:1500px';
                make('#a').observeIntersection(box, () => {});
                await wait();
                window.scrollTo(0, 3000); // jumps past the box: the shared observer has nothing to report
                await wait();
                const b = make('#b');
                b.observeIntersection(box, ([entry]) => log.push(entry.boundingClientRect.top < 0));
                await wait();
                window.scrollTo(0, 1400);
                await wait();
                log.length = 0;
                b.observeIntersection(box, ([entry]) => log.push(entry.isIntersecting), { once: true });
                await wait();
                window.scrollTo(0, 0);
                await wait();
                window.scrollTo(0, 1400);
                await wait();
                return log;
            });
            // once: only the first call; the other callback sees the box leave and come back
            expect(log).toEqual([true, false, false]);
        });

        test('observeIntersection: a late callback receives an up-to-date entry', async ({ page }) => {
            const above = await page.evaluate(async () => {
                const box = $('#box');
                document.body.style.height = '5000px';
                box.style.cssText += ';position:absolute;top:1500px';
                make('#a').observeIntersection(box, () => {});
                await wait();
                window.scrollTo(0, 3000);
                await wait();
                make('#b').observeIntersection(box, ([entry]) => log.push(entry.boundingClientRect.top < 0));
                await wait();
                return log;
            });
            expect(above).toEqual([true]);
        });

        test('observeIntersection on a destroyed component does not keep its root alive', async ({ page }) => {
            await page.evaluate(() => {
                const root = document.createElement('div');
                const component = make('#a');
                gia.destroyInstance($('#a'));
                component.observeIntersection($('#box'), () => log.push('called'), { root });
                window.root = new WeakRef(root);
            });
            await page.evaluate(() => wait()); // a WeakRef keeps its target until the task has ended
            await page.requestGC();
            expect(await page.evaluate(() => [window.root.deref() === undefined, log])).toEqual([true, []]);
        });

        test('observeIntersection: observers with a different scrollMargin are not shared', async ({ page }) => {
            const margins = await page.evaluate(() => {
                const margins = [];
                const Native = window.IntersectionObserver;
                window.IntersectionObserver = class extends Native {
                    constructor(cb, options) {
                        super(cb, options);
                        margins.push(options.scrollMargin);
                    }
                };
                const a = make('#a');
                a.observeIntersection($('#box'), () => {}, { scrollMargin: '10px' });
                a.observeIntersection($('#box'), () => {}, { scrollMargin: '500px' });
                a.observeIntersection($('#box'), () => {}, { scrollMargin: '500px' });
                return margins;
            });
            expect(margins).toEqual(['10px', '500px']);
        });

        test('observeScroll works on a page with an element with id="lenis"', async ({ page }) => {
            const scrolls = await page.evaluate(async () => {
                $('#box').id = 'lenis';
                document.body.style.height = '5000px';
                const a = make('#a');
                a.observeScroll(({ scroll }) => log.push(scroll));
                window.scrollTo(0, 100);
                await wait();
                gia.destroyInstance($('#a'));
                window.scrollTo(0, 200);
                await wait();
                return log;
            });
            expect(scrolls).toEqual([100]);
        });
    });
}
