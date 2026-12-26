import { BaseComponentCore } from "./core";

/**
 * Global configuration options for Gia
 */
export interface GiaConfig {
	attrPrefix: string;
	autoMountComponents: boolean;
	autoBindActions: boolean;
}

/**
 * Configuration manager
 */
export interface ConfigManager {
	get<K extends keyof GiaConfig>(name: K): GiaConfig[K];
	get(name: string): any;
	set<K extends keyof GiaConfig>(name: K, value: GiaConfig[K]): void;
	set(name: string, value: any): void;
}

/** The `gia` global of the script tag builds (dist/gia.*.umd.js). */
export as namespace gia;

export const config: ConfigManager;

/**
 * Event bus listener options
 */
export interface EventBusListenerOptions {
	once?: boolean;
	signal?: AbortSignal;
}

/**
 * Event bus channel interface
 */
export interface EventBusChannel {
	emit(event: string, eventObject?: Record<string, any>): void;
	/** Returns a function that removes the listener. */
	on(event: string, handler: (detail?: any) => void, options?: boolean | EventBusListenerOptions): () => void;
	/** Returns a function that removes the listener. */
	once(event: string, handler: (detail?: any) => void, options?: EventBusListenerOptions): () => void;
	/** Removes one listener, or every listener of the event without `handler`. Returns how many were removed. */
	off(event: string, handler?: Function): number;
}

/**
 * Zero-GC high-performance event bus
 */
export interface EventBus {
	/** Returns a function that removes the listener. */
	on(event: string, handler: (detail?: any) => void, options?: boolean | EventBusListenerOptions): () => void;
	/** Returns a function that removes the listener. */
	once(event: string, handler: (detail?: any) => void, options?: EventBusListenerOptions): () => void;
	/** Removes one listener, or every listener of the event without `handler`. Returns how many were removed. */
	off(event: string, handler?: Function): number;
	emit(event: string, eventObject?: Record<string, any>): void;
	channel(namespace: string): EventBusChannel;
}

export const eventbus: EventBus;

/**
 * Intersection observer options supporting once
 */
export interface GiaIntersectionObserverInit extends IntersectionObserverInit {
	once?: boolean;
}

/**
 * DOM Scheduler functions for layout thrashing prevention
 */
export type ScheduledTask = Function;

export function measure(fn: (this: any) => void, ctx?: any): ScheduledTask;
export function mutate(fn: (this: any) => void, ctx?: any): ScheduledTask;
export function clear(task: ScheduledTask | Function): boolean;

/**
 * DOM and Functional Utilities
 */
export namespace utils {
	export function query<T extends Element = HTMLElement>(selector: string | T, context?: Element | Document): T | null;
	export function queryAll<T extends Element = HTMLElement>(
		selector: string | NodeList | T[],
		context?: Element | Document
	): NodeListOf<T> | T[];
	export function toggleClass(element: Element, className: string, condition?: boolean | null): void;
	export function addClass<T extends Element | Element[] | NodeList>(nodes: T, className: string): T;
	export function removeClass<T extends Element | Element[] | NodeList>(nodes: T, className: string): T;
	export function triggerEvent(
		element: Element,
		eventType: string,
		params?: any,
		options?: { bubbles?: boolean; cancelable?: boolean; detail?: any }
	): void;
	export function debounce<T extends (...args: any[]) => any>(
		func: T,
		wait: number
	): ((...args: Parameters<T>) => void) & { cancel(): void };
	export function throttle<T extends (...args: any[]) => any>(
		func: T,
		wait: number
	): ((...args: Parameters<T>) => void) & { cancel(): void };
}

/**
 * Scroll callback data structure
 */
export interface ScrollData {
	scroll: number;
	velocity: number;
}

/**
 * Window dimensions data structure
 */
export interface WindowDimensions {
	width: number;
	height: number;
}

/**
 * The event map of a target: `GiaEventMap<Window>["resize"]` is a UIEvent.
 * Augment HTMLElementEventMap, DocumentEventMap or WindowEventMap to add custom events.
 */
export type GiaEventMap<T> = T extends Window
	? WindowEventMap
	: T extends Document
	? DocumentEventMap
	: T extends HTMLVideoElement
	? HTMLVideoElementEventMap
	: T extends HTMLMediaElement
	? HTMLMediaElementEventMap
	: T extends SVGElement
	? SVGElementEventMap
	: T extends Element
	? HTMLElementEventMap
	: T extends MediaQueryList
	? MediaQueryListEventMap
	: {};

/**
 * Handler of `K` on `T`. Events outside of the event map (custom events) are a plain Event, which a
 * handler may narrow: `(event: CustomEvent<Item>) => ...`.
 */
export type GiaEventHandler<T, K extends string> = [K] extends [keyof GiaEventMap<T>]
	? (event: GiaEventMap<T>[K]) => void
	: { bivarianceHack(event: Event): void }["bivarianceHack"];

/** The event delegate() passes on, with the element that matches the selector as `delegateTarget`. */
export type GiaDelegatedEvent<K extends string, T extends Element = Element> = ([K] extends [keyof HTMLElementEventMap]
	? HTMLElementEventMap[K]
	: Event) & { delegateTarget: T };

/**
 * Base Component class providing core lifecycle, refs, options, observers, and state.
 */
export class BaseComponent<
	TState extends Record<string, any> = Record<string, any>,
	TOptions extends Record<string, any> = Record<string, any>,
	TRef extends Record<string, any> = Record<string, any>
> extends BaseComponentCore<TState, TOptions, TRef> {
	observeScroll(callback: (scrollData: ScrollData) => void): void;
	unobserveScroll(callback: (scrollData: ScrollData) => void): void;

	observeWindowResize(callback: (dimensions: WindowDimensions) => void): void;
	unobserveWindowResize(callback: (dimensions: WindowDimensions) => void): void;

	/**
	 * Calls `callback` with a one-entry array (`([entry]) => ...`). The array is reused between
	 * calls: read it synchronously and do not keep a reference to it. Does nothing if the element is null.
	 */
	observeResize(element: Element | null | undefined, callback: (entries: ResizeObserverEntry[]) => void): void;
	unobserveResize(element: Element | null | undefined, callback?: ((entries: ResizeObserverEntry[]) => void) | null): void;

	/**
	 * Calls `callback` with a one-entry array (`([entry]) => ...`). The array is reused between
	 * calls: read it synchronously and do not keep a reference to it. Does nothing if the element is null.
	 */
	observeIntersection(
		element: Element | null | undefined,
		callback: (entries: IntersectionObserverEntry[]) => void,
		options?: GiaIntersectionObserverInit
	): void;
	unobserveIntersection(
		element: Element | null | undefined,
		callback?: ((entries: IntersectionObserverEntry[]) => void) | null
	): void;

	observeMediaQuery(query: string, callback: (matches: boolean, mql: MediaQueryList) => void): () => void;
	unobserveMediaQuery(query: string, callback?: ((matches: boolean, mql: MediaQueryList) => void) | null): void;

	/**
	 * Loads a script by tag ID (falls back to ID + "-js", as WordPress names enqueued scripts) or URL.
	 * Resolves with `window[globalName]` when given, otherwise `true`.
	 */
	loadScript(scriptId: string, globalName?: string): Promise<any>;
	/** Loads a stylesheet by tag ID (falls back to ID + "-css", as WordPress names enqueued styles) or URL. */
	loadStyle(styleId: string): Promise<boolean>;
}

/**
 * Component with asynchronous code-splitting support
 */
export class Component<
	TState extends Record<string, any> = Record<string, any>,
	TOptions extends Record<string, any> = Record<string, any>,
	TRef extends Record<string, any> = Record<string, any>
> extends BaseComponent<TState, TOptions, TRef> {
	require(): Promise<any> | void;
}

/**
 * Component constructor type
 */
export type ComponentConstructor<T extends BaseComponentCore = BaseComponentCore> = {
	new (element: Element, options?: any): T;
	priority?: number;
	_gia_priority?: number;
};

/**
 * What a lazy loader may resolve to: a component class, or a module that exports it as `default` or
 * under the name the component is registered with.
 */
export type ComponentModule<T extends BaseComponentCore = BaseComponentCore> =
	| ComponentConstructor<T>
	| { default?: ComponentConstructor<T>; [exportName: string]: unknown };

/**
 * Component loader supporting synchronous constructors and dynamic imports (() => import(...)).
 * Dynamic imports need the full build.
 */
export type ComponentLoader<T extends BaseComponentCore = BaseComponentCore> =
	| ComponentConstructor<T>
	| ((element: Element) => Promise<ComponentModule<T>> | ComponentConstructor<T>);

/**
 * Initializes and mounts components found within the DOM context.
 * Can be called with (components, context), or (context) to mount globally registered components,
 * or () to mount globally registered components across document.documentElement.
 */
export function loadComponents(
	components?: Record<string, ComponentLoader> | Element | Document,
	context?: ParentNode
): void;

/**
 * Registers a component class in window.gia.components with optional mounting priority.
 * `name` defaults to the class name; pass it explicitly when your production build minifies
 * class names (otherwise data-component="Header" will not find the renamed class).
 */
export function register(
	ComponentClass: ComponentConstructor,
	options?: { priority?: number; name?: string }
): void;
/**
 * Registers a loader, e.g. `() => import("./Slider.js")`. It has no class name to go by, so `name` is
 * required. There is no priority: a lazy component mounts as soon as it has loaded.
 */
export function register(loader: ComponentLoader, options: { name: string }): void;

/**
 * Instantiates and mounts a component on a DOM element (a Component mounts once require() resolves).
 * Returns the existing instance if the element already has one, or null if construction failed.
 * `options` override the component's defaults (data-* attributes and data-options override both).
 * A component with its own constructor must forward them: `super(element, options)`.
 */
export function createInstance<T extends BaseComponentCore = BaseComponentCore>(
	element: Element,
	componentName: string,
	component: ComponentConstructor<T>,
	options?: Partial<T["options"]>
): T | null;

/**
 * Destroys all component instances within the context, and the one on the context itself. Defaults to the
 * whole document; does nothing if the context is null.
 */
export function removeComponents(context?: ParentNode | null): void;
/** Takes the arguments of loadComponents(). `components` is ignored: every component in `context` is destroyed. */
export function removeComponents(components: Record<string, ComponentLoader>, context: ParentNode): void;

/**
 * Destroys the component instance associated with an element, element ID or CSS selector, if there is one
 */
export function destroyInstance(element: Element | string | null | undefined): void;

/**
 * Retrieves the component instance associated with an element, element ID or CSS selector, or null
 */
export function getComponentFromElement<T extends BaseComponentCore = BaseComponentCore>(
	element: Element | string | null | undefined
): T | null;

declare global {
	interface Window {
		/** Has the whole API when Gia is loaded with a script tag, otherwise only `components` and `register`. */
		gia?: Partial<typeof import("./index")> & {
			/** The registry filled by register(). */
			components?: Record<string, ComponentLoader>;
		};
		__gia_scheduler__?: {
			reads: Function[];
			writes: Function[];
			scheduled: boolean;
			currentReads: Function[] | null;
			currentWrites: Function[] | null;
			tempReads?: Function[];
			tempWrites?: Function[];
		};
		__gia_store__?: WeakMap<Element, BaseComponentCore>;
		lenis?: any;
	}
}

