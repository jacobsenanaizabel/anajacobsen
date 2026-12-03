---
title: Moving the cats off the main thread
date: '2026-12-03'
tags: ['web-performance', 'three-js', 'web-workers']
draft: false
summary: The cats on the home page are sculpted with maths before they are drawn. That maths used to freeze the page for about a second, so it now runs in Web Workers.
---

The two cats on the home page are not 3D models loaded from a file. They are sculpted when the page opens: a handful of round shapes (ellipsoids for the body and head, cones for the legs, ears and tail) are melted together into one smooth surface, and the coat is painted on afterwards.

That is a lot of arithmetic. It took around **600 ms** for the cats and another **570 ms** for the painted meadow behind them, and all of it ran on the main thread, the same thread that answers clicks and scrolls.

## What the browser was doing

For about a second after load, the page could not respond to anything. Lighthouse reported it as _Total Blocking Time_, and you could feel it: the first scroll stuttered.

The fix is to notice that this work needs no DOM and no WebGL. It is pure maths that turns numbers into numbers, and that kind of work can move to a [Web Worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API).

## The worker

The worker receives a message, does the sculpting, and sends the result back:

```js:components/organisms/meadow/cats.worker.js
import { sculptCats } from './cat-bodies.js'

self.onmessage = () => {
  const bodies = sculptCats()
  const buffers = Object.values(bodies).flatMap((b) => [
    b.position.buffer,
    b.normal.buffer,
    b.color.buffer,
  ])
  self.postMessage(bodies, buffers)
}
```

The second argument to `postMessage` is the important part. It lists the buffers to _transfer_ instead of copy: ownership of the memory moves to the main thread, so no time is spent duplicating the vertex data.[^transfer]

## Three things that made it work

1. **Split the module.** The sculpting code moved into its own file, `cat-bodies.js`, which never touches `document` or `window`. Anything a worker imports has to follow that rule.
2. **Start early.** Both workers start before the three.js code has finished downloading, so the maths runs while the network is busy anyway.
3. **Keep a fallback.** If a worker fails, the page does the work on the main thread, exactly as before. Slower, but never broken.

> The fastest code is the code that does not run on the main thread.

The cats look exactly the same. They just no longer make the page wait for them.

[^transfer]: A transferred buffer becomes empty on the side that sent it. Here that is fine, because the worker has nothing left to do once it has answered.
