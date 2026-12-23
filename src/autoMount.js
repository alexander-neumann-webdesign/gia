import config, { getAttrs } from "./config.js";
import { loadComponentsIn } from "./loadComponents.js";
import destroyInstance from "./destroyInstance.js";
import { components } from "./store.js";

/**
 * Auto-mount state shared by every Gia bundle on the page (globalThis, like the store and the
 * config), so two full bundles run one MutationObserver and hook config.set once instead of
 * doing the same work twice. "__gia_automount__" is reserved from mangling; property names
 * without a leading underscore are never mangled.
 */
const shared = globalThis.__gia_automount__ || (globalThis.__gia_automount__ = { observer: null, hooked: false });

// Roots to mount for the current batch, in order; the Set keeps them unique.
// ⚡ BOLT OPTIMIZATION: module-scoped and cleared per batch, no per-callback allocation
const _roots = [];
const _rootSet = new Set();
// element -> its component attribute value before this batch (first attribute record wins)
const _attrChanges = new Map();
let _currentAttrName = null;
// Mounted components whose data-action elements changed in this batch
const _actionOwners = new Set();

function _queueRoot(el) {
    if (!_rootSet.has(el)) {
        _rootSet.add(el);
        _roots.push(el);
    }
}

// Queues the component `parent` belongs to when `node` (added to or removed from it) has actions
function _queueActions(node, parent, attrs) {
    const sel = attrs[8];
    if (node.matches(sel) || (node.firstElementChild !== null && node.querySelector(sel) !== null)) {
        const owner = components.get(parent?.closest(attrs[2]));
        if (owner) _actionOwners.add(owner);
    }
}

// An instance built on an older Gia bundle has no _gia_bindActions()
function _rebindActions(owner) {
    owner._gia_bindActions?.();
}

// The component attribute of an element already in the DOM was added, removed or changed
function _processAttributeChange(oldValue, el) {
    if (!el.isConnected) return; // removed in this batch: handled as a removed node
    const value = el.getAttribute(_currentAttrName);
    if (value === oldValue) return; // changed and changed back within the batch
    if (oldValue !== null) {
        destroyInstance(el); // no longer this component (also cancels a deferred mount)
    }
    if (value !== null) {
        _queueRoot(el);
    }
    // Actions inside `el` change hands between it and the component around it
    if (config.get("autoBindActions")) _queueActions(el, el.parentElement, getAttrs());
}

function handleMutations(mutations) {
    const attrs = getAttrs();
    const [, attrName, selector] = attrs;
    const bindsActions = config.get("autoBindActions");

    // ⚡ BOLT OPTIMIZATION: Use standard for loops to avoid Array/NodeList iteration overhead
    for (let m = 0; m < mutations.length; m++) {
        const mutation = mutations[m];

        if (mutation.type === "attributes") {
            if (!_attrChanges.has(mutation.target)) {
                _attrChanges.set(mutation.target, mutation.oldValue);
            }
            continue;
        }

        // Handle removed nodes
        const removed = mutation.removedNodes;
        for (let i = 0, rLen = removed.length; i < rLen; i++) {
            const node = removed[i];
            if (bindsActions && node.nodeType === 1) _queueActions(node, mutation.target, attrs);
            // A node that is connected again by the time this callback runs was moved (e.g. a
            // list re-sorted with appendChild), not removed: keep its components and their state.
            // Its addedNodes record finds them already mounted and leaves them alone.
            if (node.nodeType === 1 && !node.isConnected) {
                // ⚡ BOLT OPTIMIZATION: Destroy nested child components first in reverse DOM order
                // (bottom-up teardown). Leaf elements and single-leaf-child wrappers skip querySelectorAll.
                const child = node.firstElementChild;
                if (child !== null) {
                    if (child.nextElementSibling === null && child.firstElementChild === null) {
                        destroyInstance(child);
                    } else {
                        const nestedComponents = node.querySelectorAll(selector);
                        for (let j = nestedComponents.length - 1; j >= 0; j--) {
                            destroyInstance(nestedComponents[j]);
                        }
                    }
                }
                // Unconditional: the attribute may have been removed in the same batch
                destroyInstance(node);
            }
        }

        // Queue the added elements themselves rather than their parent, so adding one node to
        // <body> never rescans the document; text nodes are ignored.
        const added = mutation.addedNodes;
        for (let j = 0, aLen = added.length; j < aLen; j++) {
            const node = added[j];
            if (bindsActions && node.nodeType === 1) _queueActions(node, mutation.target, attrs);
            // ⚡ BOLT OPTIMIZATION: Filter synchronously; leaf elements skip querySelector completely
            if (
                node.nodeType === 1 &&
                (node.hasAttribute(attrName) || (node.firstElementChild !== null && node.querySelector(selector) !== null))
            ) {
                _queueRoot(node);
            }
        }
    }

    if (_attrChanges.size > 0) {
        _currentAttrName = attrName;
        _attrChanges.forEach(_processAttributeChange);
        _attrChanges.clear(); // release the element references
        _currentAttrName = null;
    }

    // Before mounting: components created below bind their own actions
    if (_actionOwners.size > 0) {
        _actionOwners.forEach(_rebindActions);
        _actionOwners.clear();
    }

    if (_roots.length > 0) {
        // Drop roots that were added and removed again within the batch
        let keep = 0;
        for (let i = 0; i < _roots.length; i++) {
            if (_roots[i].isConnected) _roots[keep++] = _roots[i];
        }
        _roots.length = keep;
        // One batch for every root, so mounting priority applies across all of them
        if (keep > 0) loadComponentsIn(null, _roots);
        _roots.length = 0;
        _rootSet.clear();
    }
}

export function initObserver() {
    if (typeof __GIA_MINI__ !== "undefined" && __GIA_MINI__) return;
    if (typeof document === "undefined") return;

    if (config.get("autoMountComponents") && !shared.observer) {
        const root = document.documentElement || document.body;
        const MO =
            (typeof window !== "undefined" && window.MutationObserver) ||
            (typeof MutationObserver !== "undefined" && MutationObserver);
        if (!root || !MO) return;
        shared.observer = new MO(handleMutations);
        shared.observer.observe(root, {
            childList: true,
            subtree: true,
            // Only the component attribute, so other attribute changes cost nothing
            attributes: true,
            attributeOldValue: true,
            attributeFilter: [getAttrs()[1]],
        });
    } else if (!config.get("autoMountComponents") && shared.observer) {
        shared.observer.disconnect();
        shared.observer = null;
    }
}

// Intercept config.set (once per page) to start/stop the observer when 'autoMountComponents' changes
if ((typeof __GIA_MINI__ === "undefined" || !__GIA_MINI__) && !shared.hooked) {
    shared.hooked = true;
    const originalConfigSet = config.set;
    config.set = function (name, value) {
        originalConfigSet.call(this, name, value);
        if (name === "autoMountComponents") {
            initObserver();
        } else if (name === "attrPrefix" && shared.observer) {
            // Re-observe so the attribute filter follows the new prefix
            shared.observer.disconnect();
            shared.observer = null;
            initObserver();
        }
    };
}

export default initObserver;
