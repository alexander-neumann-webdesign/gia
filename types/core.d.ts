import type {
	ScheduledTask,
	GiaEventMap,
	GiaEventHandler,
	GiaDelegatedEvent,
	EventBusChannel,
	EventBusListenerOptions,
} from "./index";

/**
 * What the BaseComponent of every build has. The nano build's BaseComponent is exactly this: it has
 * no observers and no script loading.
 */
export class BaseComponentCore<
	TState extends Record<string, any> = Record<string, any>,
	TOptions extends Record<string, any> = Record<string, any>,
	TRef extends Record<string, any> = Record<string, any>
> {
	/** `options` override the component's defaults. */
	constructor(element: Element, options?: Partial<TOptions>);

	element: Element | null;
	readonly isMounted: boolean;
	/**
	 * Aborts when the component is destroyed, with an AbortError as reason. Created on first use.
	 * For fetch() and other async work; for event listeners, listen() is cheaper.
	 */
	readonly signal: AbortSignal;
	ref: TRef;
	options: TOptions;
	/** Current state. Read-only: change it with setState(), which batches updates and calls stateChange(). */
	readonly state: TState;

	mount(): void | (() => void);
	unmount(): void;

	getRef(ref: string, prefixed?: boolean): string;
	setState(
		changes: Partial<TState> | ((prevState: Readonly<TState>) => Partial<TState>)
	): void;
	stateChange(stateChanges: Partial<TState>): void | Partial<TState>;

	/**
	 * Schedules a DOM read like the global measure(), with `this` as context. Skipped when the
	 * component is destroyed before the frame runs. Cancel it earlier with clear(task).
	 */
	measure(fn: (this: this) => void): ScheduledTask;
	/**
	 * Schedules a DOM write like the global mutate(), with `this` as context. Skipped when the
	 * component is destroyed before the frame runs. Cancel it earlier with clear(task).
	 */
	mutate(fn: (this: this) => void): ScheduledTask;

	/**
	 * Adds an event listener that is removed when the component is destroyed. The event type follows from
	 * the target and the event name. Without a target it listens on `this.element`. Does nothing if the
	 * target is null. Returns a function that removes the listener earlier.
	 */
	listen<T extends EventTarget, K extends (keyof GiaEventMap<T> & string) | (string & {})>(
		target: T | null | undefined,
		event: K,
		handler: GiaEventHandler<T, K>,
		options?: boolean | AddEventListenerOptions
	): () => void;
	listen<K extends keyof HTMLElementEventMap | (string & {})>(
		event: K,
		handler: GiaEventHandler<HTMLElement, K>,
		options?: boolean | AddEventListenerOptions
	): () => void;

	/**
	 * Listens on `this.element` for events from descendants that match `selector`. Type the element by
	 * annotating it: `(event, target: HTMLButtonElement) => ...`. A string names one of the component's methods.
	 */
	delegate<
		T extends Element = Element,
		K extends keyof HTMLElementEventMap | (string & {}) = string,
		E extends ([K] extends [keyof HTMLElementEventMap] ? HTMLElementEventMap[K] : Event) = GiaDelegatedEvent<K, T>
	>(
		selector: string,
		event: K,
		handler: ((this: this, event: E, target: T) => void) | string,
		options?: boolean | AddEventListenerOptions
	): () => void;
	find<T extends Element = HTMLElement>(selector: string): T | null;
	findAll<T extends Element = HTMLElement>(selector: string): T[];

	toggleClass<T extends Element = HTMLElement>(
		target: string | Element,
		className: string,
		condition?: boolean | null
	): T | null;
	toggleClass<T extends Element = HTMLElement>(className: string, condition?: boolean | null): T | null;

	addClass<T extends Element = HTMLElement>(target: string | Element, className?: string): T | null;
	removeClass<T extends Element = HTMLElement>(target: string | Element, className?: string): T | null;

	/**
	 * Re-scans this.ref after the component's markup changed. With autoBindActions enabled, also
	 * binds new data-action elements and releases removed ones.
	 */
	updateRefs(): void;
	emit(event: string, eventObject?: Record<string, any>): void;
	/** Subscribes on the global event bus until unmount. Returns a function that unsubscribes earlier. */
	on(event: string, handler: (detail?: any) => void, options?: boolean | EventBusListenerOptions): () => void;
	channel(namespace: string): EventBusChannel;
}
