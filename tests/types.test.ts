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
		const signal: AbortSignal | null = this.signal;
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
	mount() {}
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
