import {
	BaseComponent,
	Component,
	loadComponents,
	createInstance,
	removeComponents,
	destroyInstance,
	getComponentFromElement,
	eventbus,
	config,
	utils,
	measure,
	mutate,
	clear,
	register,
} from 'gia';

import {
	BaseComponent as NanoBaseComponent,
	loadComponents as nanoLoadComponents,
	register as nanoRegister,
} from 'gia/nano';

interface CounterState {
	count: number;
}

interface CounterOptions {
	initialCount: number;
}

interface CounterRef {
	btn: HTMLButtonElement;
	items: HTMLElement[];
}

class Counter extends BaseComponent<CounterState, CounterOptions, CounterRef> {
	mount() {
		// Validating types
		const isMounted: boolean = this.isMounted;
		const signal: AbortSignal = this.signal;
		const options: CounterOptions = this.options;
		const state: CounterState = this.state;

		this.setState({ count: 1 });
		const off: () => void = this.on('cart:add', () => {});
		off();
		// @ts-expect-error state is changed through setState(), never assigned
		this.state = { count: 2 };

		// Test listen helper
		const unlisten1: () => void = this.listen('click', () => {});
		const unlisten2: () => void = this.listen(window, 'resize', () => {});

		// Test delegate helper
		const undelegate: () => void = this.delegate<HTMLButtonElement>('.btn', 'click', (e, target) => {
			const b: HTMLButtonElement = target;
		});

		// Test find and findAll
		const foundEl: HTMLDivElement | null = this.find<HTMLDivElement>('.my-div');
		const allEls: HTMLSpanElement[] = this.findAll<HTMLSpanElement>('span');

		// Test class helpers
		this.addClass('loaded');
		this.removeClass('loaded');
		this.toggleClass('active', true);
		this.addClass('.box', 'visible');

		// Test observeMediaQuery
		const unobserveMedia: () => void = this.observeMediaQuery('(min-width: 768px)', (matches) => {
			const m: boolean = matches;
		});

		// Test observeIntersection once
		this.observeIntersection(this.element!, () => {}, { once: true, threshold: 0.5 });

		// Element observer callbacks receive a one-entry array
		this.observeIntersection(this.element!, ([entry]) => {
			const visible: boolean = entry.isIntersecting;
		});
		// Optional refs need no check, as in listen()
		this.observeResize(this.find('.optional'), () => {});
		this.unobserveResize(this.find('.optional'));
		this.observeIntersection(this.find('.optional'), () => {});
		this.unobserveIntersection(this.find('.optional'));

		this.observeResize(this.element!, ([entry]) => {
			const width: number = entry.contentRect.width;
		});

		// Test channel
		const ch = this.channel('cart');
		ch.emit('add', { id: 1 });
		ch.on('add', (data) => {});

		// Test updateRefs, emit, on
		this.updateRefs();
		this.emit('test-event', { value: 123 });
		this.on('test-event', (data) => {});

		// Test mount cleanup return
		return () => {
			// Teardown
		};
	}

	stateChange(changes: Partial<CounterState>) {
		if (changes.count !== undefined) {
			const c: number = changes.count;
		}
	}
}

class AsyncCounter extends Component<CounterState, CounterOptions, CounterRef> {
	async require() {
		await this.loadScript('vendor-lib', 'VendorLib');
	}

	mount() {
		return () => {};
	}
}

// EventBus with AbortSignal test
const controller = new AbortController();
eventbus.on('test', (data) => {}, { signal: controller.signal, once: true });
eventbus.once('once-test', (data) => {}, { signal: controller.signal });
eventbus.off('test');
const unsubscribe: () => void = eventbus.on('test', () => {});
unsubscribe();
// @ts-expect-error the listener map is internal, not part of the public EventBus API
eventbus.listeners;

// Scheduler tests
const task = measure(() => {});
mutate(() => {});
clear(task);

// Utils tests
const el = utils.query<HTMLDivElement>('#app');
const list = utils.queryAll<HTMLSpanElement>('.item');
const debounced = utils.debounce((val: string) => {}, 100);
debounced('hello');
debounced.cancel();

// Nano tests
class MinimalComp extends NanoBaseComponent {
	mount() {
		this.listen('click', () => {});
		this.on('ping', () => {});
		this.setState({ isOpen: true });
		// The nano build has no observers and no script loading
		// @ts-expect-error
		this.observeScroll(() => {});
		// @ts-expect-error
		this.observeMediaQuery('(min-width: 1px)', () => {});
		// @ts-expect-error
		this.loadScript('/x.js');
	}
}

register(Counter, { priority: 10 });
nanoRegister(MinimalComp);
loadComponents();
loadComponents(document.body);
loadComponents({
	Counter,
	LazyCounter: () => Promise.resolve(Counter),
});
nanoLoadComponents(document.body);


// this.measure() / this.mutate(): the component is `this`, and the task can be cleared
class SchedulingComponent extends BaseComponent {
	mount() {
		const task = this.measure(function () {
			this.mutate(() => this.element?.classList.add("measured"));
		});
		clear(task);
	}
}
void SchedulingComponent;

// The exact type, not just an assignable one: `any` would satisfy every other check
type Equal<A, B> = (<X>() => X extends A ? 1 : 2) extends <X>() => X extends B ? 1 : 2 ? true : false;
const is = <A, B>(..._equal: Equal<A, B> extends true ? [] : [never]) => {};

interface CartItem {
	id: number;
}

class EventComponent extends BaseComponent<{ open: boolean }, { step: number; label: string }> {
	onKey(event: KeyboardEvent) {}
	onAny(event: Event) {}
	onNothing() {}
	async onAsync(event: MouseEvent) {}
	onCart(event: CustomEvent<CartItem>) {}

	mount() {
		const video = this.find<HTMLVideoElement>('video');
		const dynamic: string = 'some' + 'event';

		// The event follows from the target and the name
		this.listen('keydown', (event) => is<typeof event, KeyboardEvent>());
		this.listen('click', (event) => is<typeof event, HTMLElementEventMap['click']>(), { passive: true });
		this.listen(window, 'popstate', (event) => is<typeof event, PopStateEvent>());
		this.listen(document, 'visibilitychange', (event) => is<typeof event, Event>());
		this.listen(document.body, 'pointerdown', (event) => is<typeof event, PointerEvent>(), true);
		this.listen(matchMedia('print'), 'change', (event) => is<typeof event, MediaQueryListEvent>());
		this.listen(video, 'enterpictureinpicture', (event) => is<typeof event, PictureInPictureEvent>());
		this.listen(this.element, 'wheel', (event) => is<typeof event, WheelEvent>());
		this.listen(Math.random() > 0.5 ? window : document.body, 'keyup', (event) => is<typeof event, KeyboardEvent>());

		// Methods, and targets that may be missing
		this.listen('keydown', this.onKey);
		this.listen(window, 'keydown', this.onAny);
		this.listen(window, 'resize', this.onNothing);
		this.listen(video, 'click', this.onAsync);
		this.listen(null, 'click', this.onNothing);

		// Custom events and names only known at runtime
		this.listen('cart:add', (event) => is<typeof event, Event>());
		this.listen('cart:add', this.onCart);
		this.listen(window, 'cart:add', (event: CustomEvent<CartItem>) => event.detail.id.toFixed());
		this.listen(new EventTarget(), 'message', (event: MessageEvent) => event.data);
		this.listen(dynamic, this.onAny);
		for (const name of ['mouseenter', 'focus'] as const) this.listen(name, (event) => is<typeof event, MouseEvent | FocusEvent>());

		// @ts-expect-error a click is no KeyboardEvent
		this.listen('click', this.onKey);
		// @ts-expect-error neither on another target
		this.listen(window, 'click', (event: KeyboardEvent) => {});
		// @ts-expect-error listen() ignores handler objects
		this.listen('click', { handleEvent() {} });

		// delegate(): the element comes from the annotation, or from the type argument
		this.delegate('.btn', 'click', (event, target) => {
			is<typeof target, Element>();
			event.clientX.toFixed();
			event.delegateTarget.matches('.btn');
		});
		this.delegate('.btn', 'keydown', (event, target: HTMLButtonElement) => {
			event.key.trim();
			event.delegateTarget.disabled = target.disabled;
		});
		this.delegate<HTMLButtonElement>('.btn', 'click', (event, target) => is<typeof target, HTMLButtonElement>());
		this.delegate('.item', 'cart:add', (event: CustomEvent<CartItem>, target) => event.detail.id.toFixed());
		this.delegate('.btn', 'click', 'onNothing');
		this.delegate('.btn', 'click', this.onAsync);
		// @ts-expect-error a click is no KeyboardEvent
		this.delegate('.btn', 'click', this.onKey);

		// off() returns how many listeners it removed
		const removed: number = eventbus.off('cart:add') + this.channel('cart').off('add', this.onNothing);
	}
}

// Options passed to an instance are the component's own, and all optional
const maybeElement = document.querySelector('#maybe');
const instance = createInstance(document.body, 'EventComponent', EventComponent, { step: 2 });
is<typeof instance, EventComponent | null>();
new EventComponent(document.body, { label: 'a' });
// @ts-expect-error unknown option
createInstance(document.body, 'EventComponent', EventComponent, { stepp: 2 });

// Missing elements are fine, as in removeComponents(document.querySelector(...))
is<ReturnType<typeof getComponentFromElement<EventComponent>>, EventComponent | null>();
getComponentFromElement(maybeElement);
destroyInstance(maybeElement);
removeComponents();
removeComponents(maybeElement);
removeComponents({ EventComponent }, document);
// @ts-expect-error loadComponents(null) mounts nothing: check the element first
loadComponents(maybeElement);

// Lazy loaders: default export, named export, or the class itself
declare const byDefault: () => Promise<{ default: typeof EventComponent }>;
declare const byName: () => Promise<{ EventComponent: typeof EventComponent; helper: () => void }>;
loadComponents({ byDefault, byName, factory: (element) => (element.id ? EventComponent : Counter) });
register(byDefault, { name: 'EventComponent' });
register(byName, { name: 'EventComponent' });
// @ts-expect-error a loader has no class name
register(byDefault);
// @ts-expect-error the default export is no component
register(() => Promise.resolve({ default: 42 }), { name: 'EventComponent' });

// The script tag builds expose the same API on window
window.gia?.loadComponents?.(document.body);
window.gia?.register?.(EventComponent, { priority: 1 });
