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
import * as utils from "../src/utils";
import { measure, mutate, clear } from "../src/scheduler";
import { autoMountTag } from "../src/autoMountScript";

if (typeof document !== "undefined") {
	const tag = autoMountTag("mini");
	if (tag) {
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
