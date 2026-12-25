// biome-ignore assist/source/organizeImports: custom sort
import { register } from "../src/registry";
import loadComponents from "../src/loadComponents";
import createInstance from "../src/createInstance";
import removeComponents from "../src/removeComponents";
import destroyInstance from "../src/destroyInstance";
import getComponentFromElement from "../src/getComponentFromElement";
import Component from "../src/Component";
import BaseComponent from "../src/BaseComponent";
import eventbus from "../src/eventbus";
import config from "../src/config";
import { initObserver } from "../src/autoMount";
import * as utils from "../src/utils";
import { measure, mutate, clear } from "../src/scheduler";
import { autoMountTag } from "../src/autoMountScript";

// Initialize the autoMount observer if configured initially (usually false)
if (typeof document !== "undefined") {
	if (typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__) {
		setTimeout(initObserver, 0);
	}
	const tag = autoMountTag("full");
	if (tag) {
		if (typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__) {
			config.set("autoMountComponents", true);
		}
		// Unless the tag is async, scripts after it that register components still have to run
		loadComponents(undefined, undefined, !tag.async);
	}
}

export {
	loadComponents,
	createInstance,
	removeComponents,
	destroyInstance,
	Component,
	BaseComponent,
	getComponentFromElement,
	register,
	eventbus,
	config,
	utils,
	measure,
	mutate,
	clear,
};

