# Cross Rate

A multi-currency converter that shows you which currencies actually moved.

Most converters tell you the rate. That's the easy half. This one also answers the harder question: over the same window, which currencies gained against each other, and by how much?

## The part that isn't just a converter

Raw exchange rates can't be compared across currencies. The Egyptian pound sits around 54 to the dollar; the euro sits around 0.85. Plotted on one axis, the EGP line flattens everything else and the picture means nothing.

So the comparison chart normalises every series to *percentage change from the same starting date*. Every line begins at 0.00% and the chart shows relative movement — which is the only way that question has an answer.

## What it does

- Convert one amount into several currencies at once, each with its own commission and its own error state
- Chart a pair over 5D, 1W, 1M, 1Y and 5Y
- Compare up to eight currencies on one normalised chart
- Save favourite pairs
- 161 currencies

## Notes on the build

- *No API key and no backend.* [Frankfurter](https://www.frankfurter.dev/) is called directly from the browser.
- *137 kB of JavaScript, gzipped.* Full first load is about 410 kB, and roughly 225 kB of that is the two web fonts.
- *Requests are cached by pair and window.* Typing in the amount field costs zero requests, and toggling the comparison chart costs zero.
- *A failing currency fails alone.* Its row shows an error and the other rows keep rendering.
- *Colour-blind-safe palette* (Okabe–Ito). The legend always carries the currency code and its percentage, so identity never depends on colour alone.
- *Responsive to 320px*, with no horizontal overflow at any width.
- *The flags are one 41 kB PNG atlas*, fetched once and reused for all 161 rows, so opening the currency picker fires no requests at all.

## Run locally

```bash
npm install
npm run dev
```


## Production build

```bash
npm run build
npm run preview
```


## Live

https://rate-comparison.pages.dev