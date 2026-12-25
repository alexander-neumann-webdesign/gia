import type {
	GiaConfig,
	ConfigManager,
	ScheduledTask,
	ScrollData,
	WindowDimensions,
	ComponentConstructor,
	ComponentLoader,
	ComponentModule,
	GiaEventMap,
	GiaEventHandler,
	GiaDelegatedEvent,
} from "./index";

export type {
	GiaConfig,
	ConfigManager,
	ScheduledTask,
	ScrollData,
	WindowDimensions,
	ComponentConstructor,
	ComponentLoader,
	ComponentModule,
	GiaEventMap,
	GiaEventHandler,
	GiaDelegatedEvent,
};

export {
	config,
	measure,
	mutate,
	clear,
	utils,
	loadComponents,
	createInstance,
	removeComponents,
	destroyInstance,
	getComponentFromElement,
	register,
} from "./index";

/** The nano build's BaseComponent has no observers and no loadScript()/loadStyle(). */
export { BaseComponentCore as BaseComponent } from "./core";
