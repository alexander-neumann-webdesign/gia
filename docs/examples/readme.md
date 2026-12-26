# Examples

39 components that can be used as they are. The [demo](https://alexander-neumann-webdesign.github.io/gia/demo/) shows each one next to controls for its options and rewrites the code with them.

## Use an example

Every example consists of three files in [`examples/`](../../examples/):

| File | Content |
| --- | --- |
| `<Name>.js` | The component |
| `<Name>.scss` | Its styles, with [custom properties](#colours-and-easing) for colours and easing. Buttons (`.btn`), form fields and type come from your site. |
| `<Name>.php` | A template part for WordPress. Its arguments are described at the top. |

1. Copy the files into your project.
2. Put the markup from the page of the example into your HTML. If it needs a library, add its tags once per page.
3. Call `loadComponents()`, unless you do that already.

The components use the global `gia` of the [script tag](../getting-started.md#with-a-script-tag) and register themselves. With a bundler, import what they use, and register them with a name:

```javascript
import { Component, register } from "gia";

export default class Tabs extends Component {
	// …
}

register(Tabs, { name: "Tabs" });
```

The demo has this version too: choose "ES module" in the JS tab.

The demo also has a button "Copy for AI". It copies all files with the options you have chosen, and what an AI has to know to adapt them.

All examples work with Full and Mini. They need no other code than their own files, the library that is named on their page, and the examples that are used in their markup.

## Colours and easing

All examples share a few custom properties. Set them once, and every component follows:

```css
:root {
	--color-accent: #0a7d5a;
	--ease-out: cubic-bezier(0.16, 1, 0.3, 1);
}
```

| Property | Default | Used for |
| --- | --- | --- |
| `--color-text` | `#111218` | Text, and dark surfaces such as tooltips |
| `--color-muted` | `#62646e` | Less important text |
| `--color-bg` | `#fff` | The background of the page |
| `--color-surface` | `#fff` | Panels, dialogs and menus |
| `--color-soft` | `#f3f4f6` | Quiet areas, and buttons next to a more important one |
| `--color-line` | `#e4e5ea` | Borders |
| `--color-accent` | `#3355ff` | Focus, selection and progress |
| `--color-on-accent` | `#fff` | Text on the accent colour |
| `--color-success`, `--color-danger` | `#0f7a52`, `#d1293d` | Messages |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Whatever appears or moves to another place |
| `--ease-in-out` | `cubic-bezier(0.75, 0, 0.25, 1)` | The zoom of the lightbox |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Large surfaces that come in from the edge |
| `--ease-back` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Small things that go a little too far and come back |

They can change at any time, for example with `document.documentElement.style.setProperty("--color-accent", "#0a7d5a")`, and for a part of the page:

```html
<section style="--color-accent: #0a7d5a">…</section>
```

The order of the files doesn't matter. Only values in a [cascade layer](https://developer.mozilla.org/en-US/docs/Web/CSS/@layer) don't replace the defaults: set them outside of the layer.

What belongs to a single component, such as `--modal-width`, is on its page.

## All examples

<!-- list -->

### Navigation

- [Header](Header.md): A site header that gets out of the way while scrolling down and comes back as soon as the visitor scrolls up.
- [OffCanvasMenu](OffCanvasMenu.md): A menu that slides in from the side. Until it is closed, neither the mouse nor the keyboard reaches the page behind it.

### Accordions & tabs

- [Accordion](Accordion.md): Questions and answers in native details elements, animated to their real height. A link with the ID of an item opens it.
- [Tabs](Tabs.md): Tabs with arrow key navigation. The panels slide and fade into each other, and a link with the ID of a tab opens it.

### Overlays

- [BottomSheet](BottomSheet.md): A sheet that comes up from the bottom edge and can be dragged, thrown and caught halfway, like in a native app.
- [Modal](Modal.md): A native dialog that fades in and out, with a link of its own: the ID in the URL opens it, and the back button closes it.
- [Toaster](Toaster.md): Short messages that stack up in a corner and disappear on their own. Hover to spread them out, swipe to dismiss one.

### Mouse

- [CustomCursor](CustomCursor.md): Replaces the mouse cursor with one that shows text, images or icons, and that snaps to buttons.
- [Magnetic](Magnetic.md): Pulls a button towards the mouse and lets it spring back. The text inside moves a little further than the button.
- [Tooltip](Tooltip.md): A tooltip that stays inside the window: Floating UI moves it to the other side where there is no room.
- [TooltipNative](TooltipNative.md): A tooltip without a library, placed by CSS anchor positioning. In a group, one tooltip glides from element to element.

### UI elements

- [ClipboardCopy](ClipboardCopy.md): A button that copies a text and says so. It keeps its width while the label changes.
- [CountUp](CountUp.md): Counts up to a number as soon as it can be seen. It reads the number, its unit and its format from the text.
- [ThemeToggle](ThemeToggle.md): Switches between a light and a dark theme and remembers the choice. Until there is one, it follows the system.
- [QRCode](QRCode.md): Draws a QR code as an SVG in the browser, so nothing has to be generated on the server.

### Media

- [ImageComparison](ImageComparison.md): Two images on top of each other and a handle between them. Underneath is a range input, so it works with the keyboard too.
- [ImageHolder](ImageHolder.md): An image that moves more slowly than the page. The browser drives the parallax itself where it can, so it never lags behind.
- [LightboxGallery](LightboxGallery.md): Opens the images of a gallery in PhotoSwipe, growing out of their thumbnails. Pinch, swipe and keyboard work, and so does the back button. PhotoSwipe is only loaded once a visitor gets to the gallery with the mouse, a finger or the keyboard.
- [Slider](Slider.md): A slider that can be swiped, dragged and moved with a trackpad, with dots, buttons and two effects.
- [VideoHolder](VideoHolder.md): A muted video in a loop, as a replacement for GIFs. It only runs while it can be seen.
- [VideoPlayer](VideoPlayer.md): A video with controls of its own: timeline, volume and subtitles. It pauses as soon as it can't be seen any more.

### Scroll & motion

- [Marquee](Marquee.md): Items that pass by without end. It can be dragged and thrown, and at a constant speed the browser animates it without any JavaScript.
- [Reveal](Reveal.md): Tells the styles when an element scrolls into view. Hundreds of them share one observer.
- [ScrollEffect](ScrollEffect.md): Writes the scroll position of an element into a CSS variable, from 0 to 1. The effect itself is a line of SCSS.
- [SplitText](SplitText.md): Splits a text into lines, words or characters that can be animated one by one. Bold words, links and emoji survive it.
- [TextFit](TextFit.md): Makes a text exactly as wide as the element around it, at every size of the window.

### Forms

- [Form](Form.md): Sends a form without leaving the page: with validation, fields that depend on others, a spinner, and a message at the end.
- [MultiStepForm](MultiStepForm.md): Splits a form into steps. The next one opens once the fields before it are valid, and the Form component sends it.
- [MultipleSelect](MultipleSelect.md): Turns a select with several choices into a list of checkboxes, with a search field if there are many.
- [RangeSlider](RangeSlider.md): A slider with one or two handles that stays in step with number inputs, so forms and filters can use it like any other field.
- [UploadField](UploadField.md): A field that files can be dropped onto. They are listed below each other, and each can be removed again before the form is sent.

### Complex

- [FilterableList](FilterableList.md): Filters, searches and sorts a list. The items glide to their new place in a view transition, and the filters are part of the URL.
- [FilterableListClassic](FilterableListClassic.md): The same list for browsers without view transitions: the component measures and moves every item itself.
- [FilterableListGSAP](FilterableListGSAP.md): The same list for sites that use GSAP anyway: its Flip plugin moves the items.
- [MapLibreMap](MapLibreMap.md): A map that is drawn by the graphics card, flat or as a globe, with markers and popups.
- [OpenStreetMap](OpenStreetMap.md): A light map made of images, with markers and popups. Works without WebGL.
- [MatterPhysicsBackground](MatterPhysicsBackground.md): Shapes that fall, bounce and can be thrown around behind the content of a section. It rests while it can't be seen.
- [PongGame](PongGame.md): Pong against the computer, drawn on a canvas. It runs at the same speed on every display.
- [TodoApp](TodoApp.md): A list of tasks that is still there after a reload, and that tells screen readers what has changed.

<!-- /list -->
