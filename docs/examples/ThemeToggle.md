<!-- Built by scripts/docs.mjs from demo/src/components/ThemeToggle.mjs and examples/ThemeToggle.php. Run `npm run build:docs` instead of editing it. -->

# ThemeToggle

Switches between a light and a dark theme and remembers the choice. Until there is one, it follows the system.

[Try it in the demo](https://alexander-neumann-webdesign.github.io/gia/demo/pages/ThemeToggle.html) · Files: [ThemeToggle.js](../../examples/ThemeToggle.js), [ThemeToggle.scss](../../examples/ThemeToggle.scss), [ThemeToggle.php](../../examples/ThemeToggle.php) · [How to use an example](readme.md#use-an-example)

- Emits `theme:change` with `{ storageKey, theme }` on the event bus. Other toggles with the same `storageKey` follow it.

## Markup

```html
<button type="button" data-component="ThemeToggle" aria-label="Toggle dark mode">
	<svg class="icon-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>
	<svg class="icon-dark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>
</button>
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `storageKey` | string | `"site-theme"` | Where the choice is stored in localStorage. Toggles with the same key stay in step. |
| `themeAttribute` | string | `"data-theme"` | The attribute of the html element that the SCSS reacts to. |
| `lightThemeName` | string | `"light"` | Its value in the light theme. |
| `darkThemeName` | string | `"dark"` | Its value in the dark theme. |

Set them [in the markup](../options.md): together as JSON in `data-options`, or one by one, e.g. `data-storage-key`.

## WordPress

From the head of `examples/ThemeToggle.php`:

```text
Switch between the light and the dark theme. A page can have several of them.

Without a choice of the visitor the theme follows the system. To set it before the first paint, put this
into the <head>:
<script>
    document.documentElement.dataset.theme = localStorage.getItem('site-theme')
        || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
</script>

get_template_part('template-parts/theme-toggle');
```
