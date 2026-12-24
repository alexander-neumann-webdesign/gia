const { test, expect } = require('@playwright/test');
const path = require('path');

// The build shortens Gia's private names. On a component they share the object with the fields and
// methods of the component's author, so they must never end up as a plain letter such as `w`.
for (const tier of ['full', 'mini', 'nano']) {
    test.describe(`gia.${tier}.umd.js: private names of a component`, () => {
        test.beforeEach(async ({ page }) => {
            await page.setContent('<div id="root"></div>');
            await page.addScriptTag({ path: path.join(__dirname, `../dist/gia.${tier}.umd.js`) });
        });

        test('every short name on an instance or its prototypes starts with an underscore', async ({ page }) => {
            const names = await page.evaluate(async () => {
                class Probe extends (gia.Component || gia.BaseComponent) {
                    constructor(el) {
                        super(el);
                        this.ref = { item: null };
                        this.options = { size: 1 };
                        this.setState({ open: false });
                    }
                    mount() {
                        const own = new AbortController();
                        this.listen('click', () => {}, { signal: own.signal });
                        this.on('probe', () => {});
                        this.addClass('on');
                        this.mutate(() => {});
                        if (gia.eventbus) {
                            this.observeScroll(() => {});
                            this.observeIntersection(this.element, () => {}, { once: true });
                        }
                        return () => {};
                    }
                    act() {}
                }
                gia.config.set('autoBindActions', true);
                const root = document.getElementById('root');
                root.innerHTML = '<b data-ref="item" data-action="click->act"></b>';
                const found = new Set();
                const collect = (instance) => {
                    for (let o = instance; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
                        Object.getOwnPropertyNames(o).forEach((name) => found.add(name));
                    }
                };
                const instance = gia.createInstance(root, 'Probe', Probe);
                collect(instance); // state changes are still pending
                await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                collect(instance);
                gia.destroyInstance(root);
                collect(instance);
                return [...found];
            });
            expect(names).toContain('_name');
            // "on" is public API
            expect(names.filter((name) => name.length <= 2 && !name.startsWith('_'))).toEqual(['on']);
        });

        for (const kind of ['fields', 'methods']) {
            test(`one-letter ${kind} of a component do not clash with Gia`, async ({ page }) => {
                const run = (own) => page.evaluate(async ([kind, own]) => {
                    const letters = own ? [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ$_'] : [];
                    const log = [];
                    const errors = [];
                    const consoleError = console.error;
                    console.error = (...args) => errors.push(args.map(String).join(' '));
                    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                    class Item extends gia.BaseComponent {
                        constructor(el) {
                            super(el);
                            this.ref = { button: null };
                            this.options = { step: 1 };
                            this.setState({ count: 0 });
                            if (kind === 'fields') letters.forEach((name) => (this[name] = `own ${name}`));
                        }
                        mount() {
                            this.listen('click', () => {
                                log.push('click');
                                this.setState({ count: this.state.count + this.options.step });
                            });
                            this.on('ping', () => log.push('ping'));
                            this.addClass('on');
                            this.mutate(() => log.push('task'));
                            if (gia.eventbus) this.observeWindowResize(() => log.push('resize'));
                            return () => log.push('cleanup');
                        }
                        act() { log.push('act'); }
                        stateChange({ count }) { log.push(`state ${count}`); }
                        unmount() { log.push('unmount'); }
                    }
                    if (kind === 'methods') {
                        letters.forEach((name) => (Item.prototype[name] = () => `own ${name}`));
                    }

                    gia.config.set('autoBindActions', true);
                    const root = document.getElementById('root');
                    root.className = '';
                    root.innerHTML = '<button data-ref="button" data-action="click->act"></button>';
                    const item = gia.createInstance(root, 'Item', Item);
                    await frames();
                    item.ref.button.click();
                    await frames();
                    window.dispatchEvent(new Event('resize'));
                    item.emit('ping');
                    const changed = letters.filter((name) =>
                        (kind === 'fields' ? item[name] : item[name]?.()) !== `own ${name}`);
                    gia.destroyInstance(root);
                    root.firstChild.click();
                    window.dispatchEvent(new Event('resize'));
                    console.error = consoleError;
                    return { log, errors, changed, className: root.className };
                }, [kind, own]);

                const expected = await run(false);
                expect(expected.log).toEqual(expect.arrayContaining(['state 0', 'click', 'state 1', 'ping', 'task', 'cleanup', 'unmount']));
                expect(expected.errors).toEqual([]);
                expect(await run(true)).toEqual(expected);
            });
        }
    });
}
