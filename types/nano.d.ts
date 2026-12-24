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
	BaseComponent,
	loadComponents,
	createInstance,
	removeComponents,
	destroyInstance,
	getComponentFromElement,
	register,
} from "./index";

