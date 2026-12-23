import { test, expect } from '@playwright/test';
import { JSDOM } from 'jsdom';
import BaseComponent from '../src/BaseComponent.js';
import createInstance from '../src/createInstance.js';
import destroyInstance from '../src/destroyInstance.js';
import loadComponents from '../src/loadComponents.js';
import getComponentFromElement from '../src/getComponentFromElement.js';
import config from '../src/config.js';

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

test.describe('Isolation between components, and option precedence', () => {
    let window;
    let document;
    let saved;
    let errors;
    let originalError;

    const mk = (html) => {
        const wrap = document.createElement('div');
        wrap.innerHTML = html;
        const el = wrap.firstElementChild;
        document.body.appendChild(el);
        return el;
    };

    test.beforeEach(() => {
        window = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost/' }).window;
        document = window.document;
        saved = { AbortController: global.AbortController, AbortSignal: global.AbortSignal };
        global.window = window;
        global.document = document;
        global.AbortController = window.AbortController;
        global.AbortSignal = window.AbortSignal;
        window.requestAnimationFrame = (cb) => setTimeout(cb, 0);
        errors = [];
        originalError = console.error;
        console.error = (...args) => errors.push(args);
    });

    test.afterEach(() => {
        console.error = originalError;
        config.set('autoBindActions', false);
        delete global.window;
        delete global.document;
        global.AbortController = saved.AbortController;
        global.AbortSignal = saved.AbortSignal;
    });

    test.describe('state flush', () => {
        test('a throwing stateChange() is reported and later components still update', async () => {
            const calls = [];
            class Bad extends BaseComponent {
                stateChange(changes) {
                    calls.push(['bad', changes]);
                    if (changes.n === 1) throw new Error('boom');
                }
            }
            class Good extends BaseComponent {
                stateChange(changes) { calls.push(['good', changes]); }
            }
            const bad = createInstance(mk('<div data-component="Bad"></div>'), 'Bad', Bad);
            const good = createInstance(mk('<div data-component="Good"></div>'), 'Good', Good);
            bad.setState({ n: 1 });
            good.setState({ n: 1 });
            await tick();
            expect(calls).toEqual([['bad', { n: 1 }], ['good', { n: 1 }]]);
            expect(good.element.getAttribute('data-n')).toBe('1');
            expect(errors.length).toBe(1);
            expect(errors[0][0]).toContain('"Bad"');
            expect(errors[0][1].message).toBe('boom');

            // The failing component keeps working, and nothing is reported twice
            bad.setState({ n: 2 });
            await tick();
            expect(calls.length).toBe(3);
            expect(calls[2]).toEqual(['bad', { n: 2 }]);
        });

        test('a state key that is no valid attribute name does not block anything for good', async () => {
            const calls = [];
            class C extends BaseComponent {
                stateChange(changes) { calls.push([this._name, changes]); }
            }
            const a = createInstance(mk('<div data-component="A"></div>'), 'A', C);
            const b = createInstance(mk('<div data-component="B"></div>'), 'B', C);
            a.setState({ 'not valid=': 1 });
            b.setState({ n: 1 });
            await tick();
            expect(calls).toEqual([['B', { n: 1 }]]);
            expect(errors.length).toBe(1);

            a.setState({ n: 2 });
            await tick();
            expect(calls[1]).toEqual(['A', { n: 2 }]);
        });
    });

    test.describe('data-action modifiers with debounce / throttle', () => {
        const bind = (action, tag = 'div') => {
            config.set('autoBindActions', true);
            const calls = [];
            class Act extends BaseComponent {
                go(e) { calls.push(e); }
            }
            const el = mk(`<section data-component="Act"><${tag} data-action="${action}"><i></i></${tag}></section>`);
            const inst = createInstance(el, 'Act', Act);
            return { calls, inst, target: el.firstElementChild };
        };
        const fire = (el, type, init = {}) => {
            const Ctor = init.key ? window.KeyboardEvent : window.Event;
            const e = new Ctor(type, { bubbles: true, cancelable: true, ...init });
            el.dispatchEvent(e);
            return e;
        };

        for (const mod of ['debounce.20', 'throttle.20']) {
            test(`.prevent and .stop act on every event with .${mod}`, async () => {
                const { calls, target, inst } = bind(`submit.prevent.stop.${mod}->go`, 'form');
                let bubbled = 0;
                inst.element.addEventListener('submit', () => bubbled++);
                const events = [fire(target, 'submit'), fire(target, 'submit'), fire(target, 'submit')];
                expect(events.map((e) => e.defaultPrevented)).toEqual([true, true, true]);
                expect(bubbled).toBe(0);
                await tick(60);
                expect(calls.length).toBe(mod.startsWith('debounce') ? 1 : 2);
                expect(calls[calls.length - 1]).toBe(events[2]);
            });
        }

        test('a filtered key neither replaces nor delays a debounced one', async () => {
            const { calls, target } = bind('keydown.enter.debounce.20->go');
            const enter = fire(target, 'keydown', { key: 'Enter' });
            fire(target, 'keydown', { key: 'a' });
            await tick(60);
            expect(calls).toEqual([enter]);
        });

        test('a filtered key does not use up the throttle window', () => {
            const { calls, target } = bind('keydown.enter.throttle.1000->go');
            fire(target, 'keydown', { key: 'a' });
            const enter = fire(target, 'keydown', { key: 'Enter' });
            expect(calls).toEqual([enter]);
        });

        test('.self and .outside filter before debouncing', async () => {
            const self = bind('click.self.debounce.20->go');
            const own = fire(self.target, 'click');
            fire(self.target.firstElementChild, 'click');
            const outside = bind('click.outside.once.debounce.20->go');
            const out = fire(document.body, 'click');
            fire(outside.target, 'click');
            await tick(60);
            expect(self.calls).toEqual([own]);
            expect(outside.calls).toEqual([out]);
            fire(document.body, 'click');
            await tick(60);
            expect(outside.calls).toEqual([out]);
        });

        test('a pending call is dropped when the component is destroyed', async () => {
            const { calls, target, inst } = bind('click.prevent.debounce.20->go');
            fire(target, 'click');
            inst._destroy();
            await tick(60);
            expect(calls).toEqual([]);
        });
    });

    test.describe('options passed to createInstance()', () => {
        class Opt extends BaseComponent {
            constructor(element, options) {
                super(element, options);
                this.options = { speed: 300, loop: true, theme: 'light' };
            }
        }

        test('win over component defaults, and the passed object is not changed', () => {
            const passed = { speed: 5, extra: 'x', theme: undefined };
            const inst = createInstance(mk('<div></div>'), 'Opt', Opt, passed);
            expect(inst.options).toEqual({ speed: 5, loop: true, theme: 'light', extra: 'x' });
            expect(passed).toEqual({ speed: 5, extra: 'x', theme: undefined });
        });

        test('are overridden by data-* attributes and data-options', () => {
            const el = mk(`<div data-speed="7" data-options='{"loop":"json"}'></div>`);
            const inst = createInstance(el, 'Opt', Opt, { speed: 5, loop: false, theme: 'dark' });
            expect(inst.options).toEqual({ speed: 7, loop: 'json', theme: 'dark' });
        });

        test('also win over defaults a subclass changes; without them the subclass defaults win', () => {
            class Sub extends Opt {
                constructor(element, options) {
                    super(element, options);
                    this.options = { speed: 900, theme: 'blue' };
                }
            }
            const plain = createInstance(mk('<div></div>'), 'Sub', Sub);
            expect(plain.options).toEqual({ speed: 900, loop: true, theme: 'blue' });
            const inst = createInstance(mk('<div></div>'), 'Sub', Sub, { speed: 5 });
            expect(inst.options).toEqual({ speed: 5, loop: true, theme: 'blue' });
        });
    });

    test.describe('observer callbacks shared by several components', () => {
        const resize = () => window.dispatchEvent(new window.Event('resize'));

        test('run once per component and survive the others being destroyed', () => {
            let calls = 0;
            const shared = () => calls++;
            class Obs extends BaseComponent {
                mount() {
                    this.observeWindowResize(shared);
                    this.observeWindowResize(shared); // repeated by the same component: still once
                }
            }
            const a = createInstance(mk('<div></div>'), 'Obs', Obs);
            const b = createInstance(mk('<div></div>'), 'Obs', Obs);
            resize();
            expect(calls).toBe(2);
            destroyInstance(a.element);
            resize();
            expect(calls).toBe(3);
            b.unobserveWindowResize(shared);
            resize();
            expect(calls).toBe(3);
            b._destroy();
        });

        test("removing one component's callback mid-dispatch skips exactly that one", () => {
            for (const victim of [0, 2]) {
                let calls = 0;
                const shared = () => calls++;
                const inst = [0, 1, 2].map(() => createInstance(mk('<div></div>'), 'Obs', class extends BaseComponent {}));
                inst[0].observeWindowResize(shared);
                inst[1].observeWindowResize(() => inst[victim]._destroy());
                inst[2].observeWindowResize(shared);
                resize();
                // The first already ran when it is removed; the last has not run yet
                expect(calls).toBe(victim === 0 ? 2 : 1);
                inst.forEach((i) => i._destroy());
            }
        });
    });

    test.describe('data-ref on the root of a child component', () => {
        const html = (inner) => `<div data-component="P">${inner}</div>`;
        class C extends BaseComponent {
            constructor(element) {
                super(element);
                this.ref = {};
            }
        }

        for (const [name, inner] of [
            ['as a direct child', '<div class="c" data-component="C" data-ref="kid"><i data-ref="own"></i></div>'],
            ['deeper in the markup', '<ul><li><div class="c" data-component="C" data-ref="kid"><i data-ref="own"></i></div></li></ul>'],
        ]) {
            for (const [kind, schema] of [['a declared', () => ({ kid: null, own: null })], ['an empty', () => ({})]]) {
                test(`belongs to the parent ${name}, with ${kind} ref schema`, () => {
                    class P extends BaseComponent {
                        constructor(element) {
                            super(element);
                            this.ref = schema();
                        }
                    }
                    const el = mk(html(inner));
                    loadComponents({ P, C }, el);
                    const kid = el.querySelector('.c');
                    const { ref } = getComponentFromElement(el);
                    expect([].concat(ref.kid)).toEqual([kid]);
                    expect(ref.own ?? null).toBe(null); // inside the child: stays isolated
                    expect(getComponentFromElement(kid).ref.own.length).toBe(1);
                    expect(getComponentFromElement(kid).ref.kid).toBe(undefined);
                });
            }
        }

        test('a grandchild root belongs to the child only', () => {
            class P extends BaseComponent {
                constructor(element) {
                    super(element);
                    this.ref = { kid: [] };
                }
            }
            const el = mk(html('<div class="c" data-component="C"><div data-component="C" data-ref="kid"></div></div>'));
            loadComponents({ P, C }, el);
            expect(getComponentFromElement(el).ref.kid).toEqual([]);
            expect(getComponentFromElement(el.querySelector('.c')).ref.kid.length).toBe(1);
        });
    });
});
