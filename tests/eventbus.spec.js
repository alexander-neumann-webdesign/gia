import { test, expect } from '@playwright/test';
import eventbus from '../src/eventbus';

test.describe('EventBus', () => {
    test('should emit and receive events', async () => {
        let received = null;
        const data = { foo: 'bar' };

        eventbus.on('test-event', (detail) => {
            received = detail;
        });

        eventbus.emit('test-event', data);

        expect(received).toMatchObject(data);
        expect(received._name).toBe('test-event');
    });

    test('should only trigger once with once()', async () => {
        let count = 0;
        eventbus.once('once-event', () => {
            count++;
        });

        eventbus.emit('once-event');
        eventbus.emit('once-event');

        expect(count).toBe(1);
    });

    test('should remove listeners with off()', async () => {
        let count = 0;
        const handler = () => {
            count++;
        };

        eventbus.on('off-event', handler);
        eventbus.emit('off-event');
        expect(count).toBe(1);

        eventbus.off('off-event', handler);
        eventbus.emit('off-event');
        expect(count).toBe(1);
    });

    test('should clear all listeners when off() is called without handler', async () => {
        let count = 0;
        eventbus.on('clear-event', () => { count++; });
        eventbus.on('clear-event', () => { count++; });
        eventbus.emit('clear-event');
        expect(count).toBe(2);

        eventbus.off('clear-event');
        eventbus.emit('clear-event');
        expect(count).toBe(2);
    });

    test('should remove listener automatically when signal is aborted', async () => {
        const controller = new AbortController();
        let count = 0;

        eventbus.on('abort-event', () => {
            count++;
        }, { signal: controller.signal });

        eventbus.emit('abort-event');
        expect(count).toBe(1);

        controller.abort();

        eventbus.emit('abort-event');
        expect(count).toBe(1);
    });

    test('should not register listener if signal is already aborted', async () => {
        const controller = new AbortController();
        controller.abort();
        let count = 0;

        eventbus.on('pre-aborted-event', () => {
            count++;
        }, { signal: controller.signal });

        eventbus.emit('pre-aborted-event');
        expect(count).toBe(0);
    });

    test('should support both once and signal options simultaneously', async () => {
        const controller = new AbortController();
        let count = 0;

        eventbus.once('once-signal-event', () => {
            count++;
        }, { signal: controller.signal });

        controller.abort();

        eventbus.emit('once-signal-event');
        expect(count).toBe(0);
    });

    test('should attach to universal globalThis.__gia_eventbus__ singleton for multi-bundle sharing', () => {
        expect(globalThis.__gia_eventbus__).toBeDefined();
        expect(eventbus).toBe(globalThis.__gia_eventbus__);
    });

    test('should handle emit with no listeners and emit without eventObject safely', async () => {
        // Zero listeners - should not throw
        expect(() => eventbus.emit('non-existent-event')).not.toThrow();

        // Listen without passing payload
        let received = null;
        eventbus.on('no-payload-event', (evt) => {
            received = evt;
        });
        eventbus.emit('no-payload-event');
        expect(received).toEqual({ _name: 'no-payload-event' });
    });

    test('should support wildcard colon prefix subscriptions (e.g. cart:*)', async () => {
        const events = [];
        const handler = (detail) => {
            events.push(detail._name);
        };

        eventbus.on('cart:*', handler);

        eventbus.emit('cart:add', { item: 'apple' });
        eventbus.emit('cart:remove', { item: 'apple' });
        eventbus.emit('user:login', { id: 123 });

        expect(events).toEqual(['cart:add', 'cart:remove']);

        // Test unregistering wildcard
        eventbus.off('cart:*', handler);
        eventbus.emit('cart:checkout');
        expect(events).toEqual(['cart:add', 'cart:remove']);
    });

    test('should support wildcard dot prefix subscriptions (e.g. store.*)', async () => {
        const events = [];
        const handler = (detail) => {
            events.push(detail._name);
        };

        eventbus.on('store.*', handler);

        eventbus.emit('store.item', { id: 1 });
        eventbus.emit('auth.login', { user: 'alex' });

        expect(events).toEqual(['store.item']);

        eventbus.off('store.*', handler);
    });

    test('should support global wildcard subscriptions (*)', async () => {
        const events = [];
        const handler = (detail) => {
            events.push(detail._name);
        };

        eventbus.on('*', handler);

        eventbus.emit('order:created');
        eventbus.emit('notify');

        expect(events).toEqual(['order:created', 'notify']);

        eventbus.off('*', handler);
        eventbus.emit('another');
        expect(events).toEqual(['order:created', 'notify']);
    });

    test('should support wildcard subscription with once: true', async () => {
        let count = 0;
        eventbus.once('metric:*', () => {
            count++;
        });

        eventbus.emit('metric:cpu');
        eventbus.emit('metric:memory');

        expect(count).toBe(1);
    });

    test('should support namespaced channels via eventbus.channel()', async () => {
        const cart = eventbus.channel('cart');
        const items = [];
        const handler = (data) => {
            items.push(data.id);
        };

        cart.on('add', handler);
        cart.emit('add', { id: 101 });
        cart.emit('add', { id: 102 });

        expect(items).toEqual([101, 102]);

        cart.off('add', handler);
        cart.emit('add', { id: 103 });
        expect(items).toEqual([101, 102]);
    });

    test('channel once should trigger only once', async () => {
        const auth = eventbus.channel('auth');
        let loggedIn = 0;
        auth.once('login', () => {
            loggedIn++;
        });

        auth.emit('login', { user: 'test' });
        auth.emit('login', { user: 'test' });
        expect(loggedIn).toBe(1);
    });


    test('off() removes a plain listener for a handler whose earlier once() already fired', async () => {
        let count = 0;
        const handler = () => { count++; };

        eventbus.once('once-then-on', handler);
        eventbus.emit('once-then-on'); // fires and removes the once() wrapper
        expect(count).toBe(1);

        eventbus.on('once-then-on', handler);
        eventbus.off('once-then-on', handler);
        eventbus.emit('once-then-on');

        expect(count).toBe(1);
        expect(handler._wrappedHandlers['once-then-on']).toBeUndefined();
    });

    test('off() removes a plain listener for a handler whose earlier once() was aborted', async () => {
        let count = 0;
        const handler = () => { count++; };
        const ac = new AbortController();

        eventbus.once('aborted-once', handler, { signal: ac.signal });
        ac.abort();

        eventbus.on('aborted-once', handler);
        eventbus.off('aborted-once', handler);
        eventbus.emit('aborted-once');

        expect(count).toBe(0);
    });

    test('off() still removes a pending once() wrapper', async () => {
        let count = 0;
        const handler = () => { count++; };

        eventbus.once('pending-once', handler);
        eventbus.off('pending-once', handler);
        eventbus.emit('pending-once');

        expect(count).toBe(0);
    });


    test('a frozen payload is delivered as is instead of throwing', async () => {
        const payload = Object.freeze({ id: 7 });
        let received = null;
        let wildcard = null;
        eventbus.on('frozen:event', (d) => { received = d; });
        eventbus.on('frozen:*', (d) => { wildcard = d; });

        expect(() => eventbus.emit('frozen:event', payload)).not.toThrow();
        expect(received).toBe(payload);
        expect(wildcard).toBe(payload);

        eventbus.off('frozen:event');
        eventbus.off('frozen:*');
    });

    test('extensible payloads are still tagged with _name', async () => {
        const payload = { id: 1 };
        let received = null;
        const handler = (d) => { received = d; };
        eventbus.on('tagged', handler);
        eventbus.emit('tagged', payload);
        expect(received).toBe(payload);
        expect(payload._name).toBe('tagged');
        eventbus.off('tagged', handler);
    });

    test('off() removes each once() registration of the same handler in turn', async () => {
        let count = 0;
        const handler = () => { count++; };
        eventbus.once('twice-once', handler);
        eventbus.once('twice-once', handler);

        eventbus.off('twice-once', handler);
        eventbus.emit('twice-once');
        expect(count).toBe(1); // one registration left, like on() twice + off() once

        eventbus.once('twice-once', handler);
        eventbus.once('twice-once', handler);
        eventbus.off('twice-once', handler);
        eventbus.off('twice-once', handler);
        eventbus.emit('twice-once');
        expect(count).toBe(1);
    });

    test('off() prefers a once() wrapper over a plain registration of the same handler', async () => {
        let count = 0;
        const handler = () => { count++; };
        eventbus.on('mixed', handler);
        eventbus.once('mixed', handler);
        eventbus.off('mixed', handler); // removes the once() wrapper

        eventbus.emit('mixed');
        eventbus.emit('mixed');
        expect(count).toBe(2); // the plain listener keeps firing
        eventbus.off('mixed', handler);
    });

    test('on() and once() return a function that removes exactly that listener', async () => {
        const calls = [];
        const offA = eventbus.on('unsub', () => calls.push('a'));
        const offB = eventbus.once('unsub', () => calls.push('b'));
        const offWild = eventbus.on('unsub:*', () => calls.push('wild'));
        eventbus.on('unsub', () => calls.push('c'));
        offA();
        offB();
        offWild();
        eventbus.emit('unsub');
        eventbus.emit('unsub:x');
        expect(calls).toEqual(['c']);
        expect(() => offA()).not.toThrow(); // calling it again is harmless
        eventbus.off('unsub');

        const controller = new AbortController();
        controller.abort();
        expect(typeof eventbus.on('unsub', () => {}, { signal: controller.signal })).toBe('function');
    });

    test('nested wildcard prefixes fire shortest-prefix-first regardless of registration order', async () => {
        const calls = [];
        const offDeep = eventbus.on('app:cart:*', () => calls.push('app:cart:*'));
        const offShallow = eventbus.on('app:*', () => calls.push('app:*'));
        const offExact = eventbus.on('app:cart:add', () => calls.push('exact'));
        const offAll = eventbus.on('*', () => calls.push('*'));

        eventbus.emit('app:cart:add');
        expect(calls).toEqual(['exact', 'app:*', 'app:cart:*', '*']);

        offDeep();
        offShallow();
        offExact();
        offAll();
    });

    test('manual unsubscribe detaches the abort listener from AbortSignal', async () => {
        const controller = new AbortController();
        let added = 0;
        let removed = 0;
        const origAdd = controller.signal.addEventListener.bind(controller.signal);
        const origRemove = controller.signal.removeEventListener.bind(controller.signal);
        controller.signal.addEventListener = (...args) => { added++; return origAdd(...args); };
        controller.signal.removeEventListener = (...args) => { removed++; return origRemove(...args); };

        const off = eventbus.on('sig-clean', () => {}, { signal: controller.signal });
        expect(added).toBe(1);
        off();
        expect(removed).toBe(1);
    });

    test('direct off() detaches AbortSignal so a stale abort cannot remove a re-registered listener', async () => {
        const ac = new AbortController();
        let calls = 0;
        const fn = () => { calls++; };

        const off = eventbus.on('re-reg', fn, { signal: ac.signal });
        eventbus.off('re-reg', fn);
        eventbus.on('re-reg', fn);
        ac.abort();
        off(); // stale unsub handle must also be a no-op

        eventbus.emit('re-reg');
        expect(calls).toBe(1);
        eventbus.off('re-reg', fn);
    });

    test('calling an unsubscribe function twice does not remove a second identical registration', async () => {
        let calls = 0;
        const fn = () => { calls++; };
        const off1 = eventbus.on('dup-unsub', fn);
        const off2 = eventbus.on('dup-unsub', fn);

        off1();
        off1();
        eventbus.emit('dup-unsub');
        expect(calls).toBe(1);

        off2();
        eventbus.emit('dup-unsub');
        expect(calls).toBe(1);
    });

    test('two registrations of the same handler with different signals abort independently', async () => {
        const ac1 = new AbortController();
        const ac2 = new AbortController();
        let calls = 0;
        const fn = () => { calls++; };

        eventbus.on('two-sig', fn, { signal: ac1.signal });
        eventbus.on('two-sig', fn, { signal: ac2.signal });

        ac2.abort();
        eventbus.emit('two-sig');
        expect(calls).toBe(1);

        ac1.abort();
        eventbus.emit('two-sig');
        expect(calls).toBe(1);
    });

    test('off(event, handler) takes registrations in order, with or without a signal', async () => {
        const ac = new AbortController();
        let calls = 0;
        const fn = () => { calls++; };

        eventbus.on('mixed-off', fn);
        eventbus.on('mixed-off', fn, { signal: ac.signal });
        expect(eventbus.off('mixed-off', fn)).toBe(1); // the first one, without a signal
        eventbus.emit('mixed-off');
        expect(calls).toBe(1);

        ac.abort();
        eventbus.emit('mixed-off');
        expect(calls).toBe(1);
        expect(eventbus.off('mixed-off', fn)).toBe(0);
    });

    test('off(event, handler) prefers once() registrations over permanent ones', async () => {
        const ac = new AbortController();
        const log = [];
        const fn = () => log.push('call');

        eventbus.on('once-first', fn, { signal: ac.signal });
        eventbus.once('once-first', fn, { signal: ac.signal });
        eventbus.once('once-first', fn);
        eventbus.off('once-first', fn);
        eventbus.off('once-first', fn);
        eventbus.emit('once-first');
        eventbus.emit('once-first');
        expect(log).toEqual(['call', 'call']); // the permanent one is left
        ac.abort();
        eventbus.emit('once-first');
        expect(log.length).toBe(2);
    });

    test('a removed listener leaves nothing behind on its signal', async () => {
        const active = new Set();
        const signal = {
            aborted: false,
            addEventListener: (_type, fn) => active.add(fn),
            removeEventListener: (_type, fn) => active.delete(fn),
        };
        const fn = () => {};
        eventbus.on('sig-clean', fn, { signal })();
        eventbus.on('sig-clean', fn, { signal });
        eventbus.off('sig-clean', fn);
        eventbus.on('sig-clean', fn, { signal });
        eventbus.on('sig-clean', () => {}, { signal });
        eventbus.off('sig-clean');
        eventbus.on('sig-clean', fn, { signal, once: true });
        eventbus.emit('sig-clean');
        expect(active.size).toBe(0);
    });

    test('removing the last wildcard during emit clears internal prefix tracking cleanly', async () => {
        let calls = 0;
        eventbus.once('lastwild:*', () => { calls++; });
        eventbus.emit('lastwild:a');
        eventbus.emit('lastwild:b');
        expect(calls).toBe(1);
        expect(eventbus._wildPrefixes).toEqual([]);
    });

    test('an event without listeners leaves nothing behind', async () => {
        const before = Object.keys(eventbus._listeners).sort();
        const fn = () => {};
        for (let i = 0; i < 5; i++) {
            const controller = new AbortController();
            eventbus.on(`gone:off:${i}`, fn)();
            eventbus.on(`gone:all:${i}`, fn);
            eventbus.on(`gone:all:${i}`, () => {});
            expect(eventbus.off(`gone:all:${i}`)).toBe(2);
            eventbus.on(`gone:signal:${i}`, fn, { signal: controller.signal });
            controller.abort();
            eventbus.once(`gone:once:${i}`, fn); // removed while its own emit is running
            eventbus.emit(`gone:once:${i}`);
            eventbus.on(`gone:${i}:*`, fn)();
        }
        expect(Object.keys(eventbus._listeners).sort()).toEqual(before);
    });

    test('a listener added again after the last one was removed is called', async () => {
        const calls = [];
        eventbus.on('again', () => {
            calls.push('first');
            eventbus.off('again');
            eventbus.on('again', () => calls.push('second'));
        });
        eventbus.emit('again');
        eventbus.emit('again');
        eventbus.off('again');
        eventbus.on('again', () => calls.push('third'));
        eventbus.emit('again');
        eventbus.off('again');
        expect(calls).toEqual(['first', 'second', 'third']);
    });

    test('off() with an unknown handler does not detach a wildcard list from its dispatch', async () => {
        const calls = [];
        const second = () => calls.push('second');
        eventbus.on('stale:*', () => {
            calls.push('first');
            eventbus.off('stale:*', second);
        });
        eventbus.on('stale:*', second);
        expect(eventbus.off('stale:*', () => {})).toBe(0);
        eventbus.emit('stale:event');
        expect(calls).toEqual(['first']);
        eventbus.off('stale:*');
    });
});
