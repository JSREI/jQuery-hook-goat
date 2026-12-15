简体中文 | English

# Shared Handler Blind Spot Challenge Writeup

## 1. Objective

The staff-ID field submits on both Enter and blur:

```
GET /verify?staffId=alice&from=keydown&code=833a534c5696eb
GET /verify?staffId=alice&from=blur&code=833a534c5696eb
```

Goal: recover `code`, and explain why the blur branch has no attribute.

## 2. Walkthrough

### 2.1 One handler, two events

```js
$('#staffId').on('keydown blur', function (event) {
    if (event.type === 'keydown' && event.keyCode !== 13) {
        return;
    }
    var code = CryptoJS.MD5(staffId + '|' + 'multi-salt').toString().substring(0, 14);
});
```

The same function object is registered for `keydown` and `blur`.

### 2.2 The hook marks only the first

```
cc11001100-jquery-keydown-event-function="cc11001100__keydown__1"
(no blur attribute)
```

Yet pressing `Tab` still sends the request with `from=blur`. **"No attribute" does not mean "no logic".** Fall back to XHR breakpoints, global search, or reading the `keydown/1` source and noticing the `event.type` branch.

## 3. Answer

```
code = md5(staffId + "|multi-salt").slice(0, 14)
```

For `alice`: `833a534c5696eb`.

## 4. A real defect in Hook 0.4

This is not an artificial trap; it is a real bug in hook 0.4's `storeToWindow()`:

```js
if (eventFunc in eventFuncCacheMap) {          // wrong: Map needs .has()
    return eventFuncCacheMap[eventFunc];
}
eventFuncCacheMap[eventFunc] = eventFuncGlobalName;   // a function key is coerced to source text
```

Consequences: only the first event of `on('keydown blur', sameFn)` is marked, and two *different* callbacks with identical source text collide in the cache.

`tools/probe-hook.mjs` pins this behaviour as a probe, so an upstream fix will fail the probe and prompt updating this challenge.
