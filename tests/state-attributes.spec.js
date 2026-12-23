import { test, expect } from '@playwright/test';
import path from 'node:path';

for (const tier of ['full', 'mini']) {
    test.describe(`mirrored state attributes on destroy (${tier})`, () => {
        test.beforeEach(async ({ page }) => {
            await page.setContent('<!doctype html><html><body><div id="el" data-theme="dark" data-size="s" data-own="1"></div></body></html>');
            await page.addScriptTag({ path: path.join(__dirname, `../dist/gia.${tier}.umd.js`) });
            await page.evaluate(() => {
                window.el = document.querySelector('#el');
                window.frame = () => new Promise((r) => gia.mutate(r));
                window.seen = [];
                window.Box = class Box extends gia.BaseComponent {
                    mount() {
                        this.options = { isOpen: false, theme: 'light' };
                        seen.push({ ...this.options });
                    }
                };
            });
        });

        test('they get the value of the markup back, so a new instance starts from its own options', async ({ page }) => {
            const result = await page.evaluate(async () => {
                const before = { ...el.dataset };
                const box = gia.createInstance(el, 'Box', Box);
                box.setState({ isOpen: true, theme: 'blue', size: 1 });
                await frame();
                box.setState({ isOpen: false, size: null });
                await frame();
                const during = { ...el.dataset };
                gia.destroyInstance(el);
                const after = { ...el.dataset };
                gia.createInstance(el, 'Box', Box);
                return { before, after, during, seen };
            });
            expect(result).toEqual({
                before: { theme: 'dark', size: 's', own: '1' },
                after: { theme: 'dark', size: 's', own: '1' },
                during: { theme: 'blue', own: '1', isOpen: 'false' },
                seen: [{ isOpen: false, theme: 'dark' }, { isOpen: false, theme: 'dark' }],
            });
        });

        test('unmount() still sees the mirrored attributes', async ({ page }) => {
            const open = await page.evaluate(async () => {
                let open;
                Box.prototype.unmount = function () { open = this.element.dataset.isOpen; };
                gia.createInstance(el, 'Box', Box).setState({ isOpen: true });
                await frame();
                gia.destroyInstance(el);
                return open;
            });
            expect(open).toBe('true');
        });
    });
}
