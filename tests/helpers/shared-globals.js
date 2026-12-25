/**
 * Gia's bundles share objects such as the event bus on globalThis, which is right on a page. In the tests,
 * several files run in the same process: a bundle that one of them has loaded would provide the event bus
 * for the source files that the next one tests.
 *
 * Import this file before the bundles, and call removeSharedGlobals() after the last test.
 */
const sharedNames = () => Object.getOwnPropertyNames(globalThis).filter((name) => name.startsWith("__gia_"));
const before = new Set(sharedNames());

exports.removeSharedGlobals = () => {
	for (const name of sharedNames()) if (!before.has(name)) delete globalThis[name];
};
