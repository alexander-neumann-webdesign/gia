import { test, expect } from '@playwright/test';
import path from 'node:path';

// listen(), delegate(), on() and data-action keep their own list of what to undo on destroy instead of
// registering every listener with this.signal, which browsers make several times as expensive.
for (const tier of ['full', 'mini', 'nano']) {
    test.describe(`listeners and subscriptions of a component (${tier})`, () => {
        test.beforeEach(async ({ page }) => {
            page.errors = [];
            page.on('console', (m) => m.type() !== 'log' && page.errors.push(m.text()));
            page.on('pageerror', (e) => page.errors.push(String(e)));
            await page.setContent('<!doctype html><html><body><div id="a"><button class="btn">x</button></div><div id="b"></div><div id="c"></div></body></html>');
            await page.evaluate(() => {
                // Counts the controllers Gia creates
                window.controllers = 0;
                const Native = window.AbortController;
                window.AbortController = class extends Native {
                    constructor() {
                        super();
                        window.controllers++;
                    }
                };
            });
            await page.addScriptTag({ path: path.join(__dirname, `../dist/gia.${tier}.umd.js`) });
            await page.evaluate(() => {
                window.log = [];
                window.make = (id, Class) => gia.createInstance(document.getElementById(id), Class.name, Class);
                window.click = (target) => target.dispatchEvent(new Event('click', { bubbles: true }));
            });
        });

        test('work without an AbortController and are gone after destroy', async ({ page }) => {
            const result = await page.evaluate(() => {
                class X extends gia.BaseComponent {
                    mount() {
                        this.listen('click', () => log.push('root'));
                        this.listen(window, 'resize', () => log.push('window'));
                        this.delegate('.btn', 'click', () => log.push('delegate'));
                        this.on('ping', () => log.push('bus'));
                    }
                }
                const x = make('a', X);
                const fire = () => {
                    click(document.querySelector('.btn'));
                    window.dispatchEvent(new Event('resize'));
                    x.emit('ping');
                };
                fire();
                const created = window.controllers;
                gia.destroyInstance(document.getElementById('a'));
                fire();
                return [log, created, x.signal.aborted];
            });
            expect(result).toEqual([['root', 'delegate', 'window', 'bus'], 0, true]);
            expect(page.errors).toEqual([]);
        });

        test('this.signal aborts with an AbortError, and listeners added with it are removed', async ({ page }) => {
            const result = await page.evaluate(() => {
                class X extends gia.BaseComponent {
                    mount() {
                        this.element.addEventListener('click', () => log.push('click'), { signal: this.signal });
                    }
                }
                const x = make('a', X);
                const y = make('b', X);
                const signal = x.signal;
                click(x.element);
                const element = x.element;
                gia.destroyInstance(element);
                gia.destroyInstance(y.element);
                click(element);
                let thrown;
                try {
                    signal.throwIfAborted();
                } catch (e) {
                    thrown = e;
                }
                return [log, signal.aborted, signal.reason instanceof DOMException, signal.reason.name, thrown === signal.reason, y.signal.reason.name];
            });
            expect(result).toEqual([['click'], true, true, 'AbortError', true, 'AbortError']);
            expect(page.errors).toEqual([]);
        });

        test('the returned function removes one listener, once', async ({ page }) => {
            const result = await page.evaluate(() => {
                class X extends gia.BaseComponent {}
                const x = make('a', X);
                const one = x.listen('click', () => log.push('one'));
                const two = x.listen('click', () => log.push('two'));
                const bus = x.on('ping', () => log.push('bus'));
                one();
                one();
                click(x.element);
                x.emit('ping');
                bus();
                bus();
                x.emit('ping');
                gia.destroyInstance(x.element);
                two();
                // Nothing is added after destroy
                x.listen(window, 'resize', () => log.push('late'))();
                x.on('ping', () => log.push('late'))();
                window.dispatchEvent(new Event('resize'));
                return log;
            });
            expect(result).toEqual(['two', 'bus']);
            expect(page.errors).toEqual([]);
        });

        test('a listener with a signal of its own goes with whichever ends first', async ({ page }) => {
            const result = await page.evaluate(() => {
                class X extends gia.BaseComponent {}
                const x = make('a', X);
                const y = make('b', X);
                const first = new AbortController();
                const second = new AbortController();
                const aborted = AbortSignal.abort();
                x.listen(window, 'resize', () => log.push('x'), { signal: first.signal });
                y.listen(window, 'resize', () => log.push('y'), { signal: second.signal });
                x.listen(window, 'resize', () => log.push('never'), { signal: aborted });
                x.on('ping', () => log.push('bus x'), { signal: first.signal });
                y.on('ping', () => log.push('bus y'), { signal: second.signal });
                x.on('ping', () => log.push('never'), { signal: aborted });
                const fire = () => {
                    window.dispatchEvent(new Event('resize'));
                    x.emit('ping');
                    log.push('|');
                };
                fire();
                first.abort(); // the signal first
                fire();
                gia.destroyInstance(y.element); // the component first
                fire();
                gia.destroyInstance(x.element);
                second.abort();
                fire();
                return log.join(' ');
            });
            expect(result).toBe('x y bus x bus y | y bus y | | |');
            expect(page.errors).toEqual([]);
        });

        test('components that share one handler function are unsubscribed one by one, in order', async ({ page }) => {
            const result = await page.evaluate(() => {
                const shared = (event) => log.push(event.n);
                class X extends gia.BaseComponent {
                    mount() {
                        this.on('ping', shared);
                        this.on('ping', () => log.push(this.element.id));
                    }
                }
                const [a, b, c] = ['a', 'b', 'c'].map((id) => make(id, X));
                const fire = (n) => {
                    a.emit('ping', { n });
                    log.push('|');
                };
                fire(1);
                gia.destroyInstance(b.element);
                fire(2);
                gia.destroyInstance(c.element);
                fire(3);
                // The bus finds the listener of a component by its handler as well
                if (gia.eventbus) log.push(gia.eventbus.off('ping', shared), gia.eventbus.off('ping', shared));
                fire(4);
                gia.destroyInstance(a.element);
                fire(5);
                return log.join(' ');
            });
            expect(result).toBe(`1 a 1 b 1 c | 2 a 2 c | 3 a | ${tier === 'nano' ? '4 a' : '1 0 a'} | |`);
            expect(page.errors).toEqual([]);
        });

        test('nothing runs any more while unmount() does', async ({ page }) => {
            const result = await page.evaluate((tier) => {
                gia.config.set('autoBindActions', true);
                document.querySelector('.btn').setAttribute('data-action', 'click->action');
                class X extends gia.BaseComponent {
                    mount() {
                        this.listen('click', () => log.push('listen'));
                        this.delegate('.btn', 'click', () => log.push('delegate'));
                        this.on('ping', () => log.push('bus'));
                    }
                    action() {
                        log.push('action');
                    }
                    unmount() {
                        log.push('unmount');
                        click(this.find('.btn'));
                        this.emit('ping');
                    }
                }
                const x = make('a', X);
                click(x.find('.btn'));
                x.emit('ping');
                gia.destroyInstance(x.element);
                return log.join(' ');
            }, tier);
            expect(result).toBe(`${tier === 'full' ? 'action ' : ''}listen delegate bus unmount`);
        });

        test('a thousand components on one event mount and unmount without the bus slowing down', async ({ page }) => {
            const result = await page.evaluate(() => {
                let calls = 0;
                class X extends gia.BaseComponent {
                    mount() {
                        this.on('ping', this.ping);
                    }
                    ping() {
                        calls++;
                    }
                }
                const root = document.createElement('div');
                root.innerHTML = '<div data-component="X"></div>'.repeat(1000);
                document.body.appendChild(root);
                gia.loadComponents({ X }, root);
                const first = gia.getComponentFromElement(root.firstChild);
                first.emit('ping');
                const mounted = calls;
                // Half of them in document order, the rest the way removeComponents() goes
                for (let i = 1; i < 500; i++) gia.destroyInstance(root.children[i]);
                first.emit('ping');
                const half = calls - mounted;
                gia.removeComponents(root);
                first.emit('ping');
                return [mounted, half, calls - mounted - half];
            });
            expect(result).toEqual([1000, 501, 0]);
            expect(page.errors).toEqual([]);
        });
    });
}
