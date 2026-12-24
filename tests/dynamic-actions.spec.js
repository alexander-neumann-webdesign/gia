import { test, expect } from '@playwright/test';
import path from 'node:path';

const dist = path.join(__dirname, '../dist/gia.full.umd.js');

/** Page with `Host` (public methods log to window.calls) and `Child` registered. */
async function setup(page, body, { autoMount = false, prefix = 'data' } = {}) {
    await page.setContent(`<!doctype html><html><body>${body}</body></html>`);
    await page.addScriptTag({ path: dist });
    await page.evaluate(({ autoMount, prefix }) => {
        window.calls = [];
        window.warnings = [];
        const warn = console.warn;
        console.warn = (...a) => { window.warnings.push(a.join(' ')); warn(...a); };
        window.Host = class Host extends window.gia.BaseComponent {
            go() { window.calls.push('Host.go'); }
            other() { window.calls.push('Host.other'); }
        };
        window.Child = class Child extends window.gia.BaseComponent {
            go() { window.calls.push('Child.go'); }
        };
        window.$ = (sel) => document.querySelector(sel);
        window.inst = (sel) => window.gia.getComponentFromElement(window.$(sel));
        window.settle = () => new Promise((r) => setTimeout(r, 0));
        window.gia.config.set('attrPrefix', prefix);
        window.gia.config.set('autoBindActions', true);
        window.gia.config.set('autoMountComponents', autoMount);
        window.gia.register(window.Host, { name: 'Host' });
        window.gia.register(window.Child, { name: 'Child' });
        window.gia.loadComponents();
    }, { autoMount, prefix });
}

const HOST = '<div id="host" data-component="Host"><button id="old" data-action="click->go"></button></div>';

test.describe('updateRefs() binds data-action elements added after mount', () => {
    test('new elements are bound once, existing ones are not bound twice', async ({ page }) => {
        await setup(page, HOST);
        const calls = await page.evaluate(() => {
            const host = window.$('#host');
            host.insertAdjacentHTML('beforeend', '<p><button id="new" data-action="click->other"></button></p>');
            window.inst('#host').updateRefs();
            window.inst('#host').updateRefs();
            window.$('#new').click();
            window.$('#old').click();
            return window.calls;
        });
        expect(calls).toEqual(['Host.other', 'Host.go']);
    });

    test('listeners of removed elements are released, including .outside on the document', async ({ page }) => {
        await setup(page, '<div id="host" data-component="Host"><div id="menu" data-action="click.outside->go"></div><button id="b" data-action="click.debounce.10->other"></button></div>');
        const calls = await page.evaluate(async () => {
            document.body.click();
            const before = [...window.calls];
            const button = window.$('#b');
            button.click(); // pending debounce
            window.calls.length = 0;
            window.$('#host').textContent = '';
            window.inst('#host').updateRefs();
            document.body.click();
            button.click();
            await new Promise((r) => setTimeout(r, 40));
            const after = [...window.calls];
            // Back in the component: bound again
            window.$('#host').append(button);
            window.inst('#host').updateRefs();
            button.click();
            await new Promise((r) => setTimeout(r, 40));
            return { before, after, again: window.calls };
        });
        expect(calls).toEqual({ before: ['Host.go'], after: [], again: ['Host.other'] });
    });

    test('an .outside action of a removed element never fires, even before updateRefs()', async ({ page }) => {
        await setup(page, '<div data-component="Host"><p><i data-action="click.outside->go"></i></p></div>');
        const calls = await page.evaluate(() => {
            window.$('i').remove();
            document.body.click();
            return window.calls;
        });
        expect(calls).toEqual([]);
    });

    test('does nothing when autoBindActions is off, and warns once per bad action', async ({ page }) => {
        await setup(page, HOST);
        const result = await page.evaluate(() => {
            window.$('#host').insertAdjacentHTML('beforeend', '<i data-action="click->missing"></i>');
            window.inst('#host').updateRefs();
            window.inst('#host').updateRefs();
            const warned = window.warnings.filter((w) => w.includes('missing')).length;
            window.gia.config.set('autoBindActions', false);
            window.$('#host').insertAdjacentHTML('beforeend', '<b data-action="click->go"></b>');
            window.inst('#host').updateRefs();
            window.$('#host b').click();
            return { warned, calls: window.calls };
        });
        expect(result).toEqual({ warned: 1, calls: [] });
    });

    test("a component's own _bindActions() method is never called by Gia", async ({ page }) => {
        await setup(page, HOST);
        const calls = await page.evaluate(() => {
            window.Own = class extends window.Host {
                _bindActions() { window.calls.push('own'); }
            };
            const el = document.createElement('div');
            el.innerHTML = '<b data-action="click->go"></b>';
            window.gia.createInstance(el, 'Own', window.Own).updateRefs();
            el.firstChild.click();
            return window.calls;
        });
        expect(calls).toEqual(['Host.go']);
    });

    test('everything is unbound when the component is destroyed', async ({ page }) => {
        await setup(page, HOST);
        const calls = await page.evaluate(() => {
            window.$('#host').insertAdjacentHTML('beforeend', '<b data-action="click->go"></b>');
            const inst = window.inst('#host');
            inst.updateRefs();
            window.gia.destroyInstance(window.$('#host'));
            inst.updateRefs(); // harmless afterwards
            window.$('#host b').click();
            window.$('#old').click();
            return window.calls;
        });
        expect(calls).toEqual([]);
    });
});

test.describe('auto-mounting binds data-action elements automatically', () => {
    for (const prefix of ['data', 'g']) {
        test(`added, moved and removed elements follow their component (${prefix}- prefix)`, async ({ page }) => {
            const p = prefix;
            await setup(page, `<div id="a" ${p}-component="Host"></div><div id="b" ${p}-component="Child"></div>`, { autoMount: true, prefix });
            const steps = await page.evaluate(async (p) => {
                const steps = [];
                const step = async (fn) => {
                    fn();
                    await window.settle();
                    window.calls.length = 0;
                    btn.click();
                    document.body.click();
                    steps.push([...window.calls]);
                };
                const wrap = document.createElement('p');
                wrap.innerHTML = `<button ${p}-action="click->go"></button>`;
                const btn = wrap.firstChild;
                await step(() => window.$('#a').append(wrap));
                await step(() => window.$('#b').append(wrap));
                await step(() => wrap.remove());
                await step(() => window.$('#a').append(btn));
                return steps;
            }, p);
            expect(steps).toEqual([['Host.go'], ['Child.go'], [], ['Host.go']]);
        });
    }

    test('an .outside listener goes away with its element', async ({ page }) => {
        await setup(page, '<div id="host" data-component="Host"><div id="m" data-action="click.outside->go"></div></div>', { autoMount: true });
        const calls = await page.evaluate(async () => {
            window.$('#m').remove();
            await window.settle();
            document.body.click();
            return window.calls;
        });
        expect(calls).toEqual([]);
    });

    test('actions change owner when data-component is added to or removed from an element', async ({ page }) => {
        await setup(page, '<div id="host" data-component="Host"><section id="s"><button data-action="click->go"></button></section></div>', { autoMount: true });
        const calls = await page.evaluate(async () => {
            window.$('#s').setAttribute('data-component', 'Child');
            await window.settle();
            window.$('button').click();
            window.$('#s').removeAttribute('data-component');
            await window.settle();
            window.$('button').click();
            return window.calls;
        });
        expect(calls).toEqual(['Child.go', 'Host.go']);
    });

    test('a component added in the same change binds its own actions, the parent the rest', async ({ page }) => {
        await setup(page, HOST, { autoMount: true });
        const calls = await page.evaluate(async () => {
            window.$('#host').insertAdjacentHTML('beforeend',
                '<div data-component="Child"><button id="c" data-action="click->go"></button></div><button id="n" data-action="click->other"></button>');
            await window.settle();
            window.$('#c').click();
            window.$('#n').click();
            return window.calls;
        });
        expect(calls).toEqual(['Child.go', 'Host.other']);
    });

    test('plain insertions do not touch the component', async ({ page }) => {
        await setup(page, HOST, { autoMount: true });
        const queries = await page.evaluate(async () => {
            const host = window.$('#host');
            let queries = 0;
            host.querySelectorAll = (sel) => { queries++; return Element.prototype.querySelectorAll.call(host, sel); };
            host.insertAdjacentHTML('beforeend', 'text <p><b>plain</b></p>');
            await window.settle();
            const plain = queries;
            for (let i = 0; i < 20; i++) host.insertAdjacentHTML('beforeend', '<b data-action="click->go"></b>');
            await window.settle();
            return { plain, batched: queries };
        });
        expect(queries).toEqual({ plain: 0, batched: 1 });
    });
});

test.describe("data-action on a child component's root", () => {
    for (const [name, open, close] of [['direct child', '', ''], ['deeper child', '<p>', '</p>']]) {
        test(`is bound by the child only (${name})`, async ({ page }) => {
            await setup(page, `<div data-component="Host">${open}<b id="c" data-component="Child" data-action="click->go"></b>${close}</div>`);
            expect(await page.evaluate(() => { window.$('#c').click(); return window.calls; })).toEqual(['Child.go']);
            expect(await page.evaluate(() => window.warnings)).toEqual([]);
        });
    }
});

test.describe('.once with filters', () => {
    test('is used up by the first event that passes the filters', async ({ page }) => {
        await setup(page, '<div data-component="Host"><input data-action="keydown.enter.once->go"><p data-action="click.self.once->other"><i></i></p><b data-action="focus.once->go"></b></div>');
        const calls = await page.evaluate(() => {
            const key = (k) => window.$('input').dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
            ['a', 'Enter', 'b', 'Enter'].forEach(key);
            window.$('i').click();
            window.$('p').click();
            window.$('p').click();
            window.$('b').dispatchEvent(new Event('focus'));
            window.$('b').dispatchEvent(new Event('focus'));
            return window.calls;
        });
        expect(calls).toEqual(['Host.go', 'Host.other', 'Host.go']);
    });
});

test.describe('actions are bound right before mount()', () => {
    const run = (page, fn) => page.evaluate(`(${fn})(window.gia, (ms) => new Promise((r) => setTimeout(r, ms)))`);

    test('handlers defined as class fields are found', async ({ page }) => {
        await setup(page, '<div id="el" data-action="click->go"></div>');
        const result = await run(page, (gia) => {
            let hits = 0;
            class Fields extends gia.BaseComponent {
                go = () => { hits++; };
            }
            const el = window.$('#el');
            gia.createInstance(el, 'Fields', Fields);
            el.click();
            return { hits, warnings: window.warnings };
        });
        expect(result).toEqual({ hits: 1, warnings: [] });
    });

    test('an action does not run while require() is pending, also not through updateRefs()', async ({ page }) => {
        await setup(page, '<div id="el"><button id="b" data-action="click->go"></button></div>');
        const calls = await run(page, async (gia, wait) => {
            const calls = [];
            class Slow extends gia.Component {
                async require() {
                    this.updateRefs();
                    await wait(20);
                }
                mount() {
                    calls.push('mount');
                    window.$('#b').click(); // already bound in mount()
                }
                go() { calls.push('go'); }
            }
            gia.createInstance(window.$('#el'), 'Slow', Slow);
            window.$('#b').click();
            await wait(60);
            window.$('#b').click();
            return calls;
        });
        expect(calls).toEqual(['mount', 'go', 'go']);
    });

    test('auto-mount does not bind actions added while require() is pending', async ({ page }) => {
        await setup(page, '<div id="el"></div>', { autoMount: true });
        const calls = await run(page, async (gia, wait) => {
            const calls = [];
            class Slow extends gia.Component {
                async require() { await wait(30); }
                mount() { calls.push('mount'); }
                go() { calls.push('go'); }
            }
            const el = window.$('#el');
            el.dataset.component = 'Slow';
            gia.register(Slow, { name: 'Slow' });
            await wait(5);
            el.innerHTML = '<button id="b" data-action="click->go"></button>';
            await wait(5);
            window.$('#b').click();
            await wait(60);
            window.$('#b').click();
            return calls;
        });
        expect(calls).toEqual(['mount', 'go']);
    });
});
