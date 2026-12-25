// biome-ignore assist/source/organizeImports: custom sort
import { register } from "../src/registry";
import loadComponents from "../src/loadComponents";
import createInstance from "../src/createInstance";
import removeComponents from "../src/removeComponents";
import destroyInstance from "../src/destroyInstance";
import getComponentFromElement from "../src/getComponentFromElement";
import BaseComponent from "../src/BaseComponent";
import config from "../src/config";
import * as utils from "../src/utils";
import { measure, mutate, clear } from "../src/scheduler";
import { autoMountTag } from "../src/autoMountScript";

if (typeof document !== "undefined") {
	const tag = autoMountTag("nano");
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
	BaseComponent,
	getComponentFromElement,
	register,
	config,
	utils,
	measure,
	mutate,
	clear,
};

