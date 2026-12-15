简体中文 | English

# Drag Signature Challenge Writeup

## 1. Objective

Pressing down on a work-order card reports:

```
GET /verify?id=drag-7&y=193&dragTok=30350bd54f4c94752aaa
```

Goal: recover how `dragTok` is built and how the Y coordinate participates.

## 2. Walkthrough

### 2.1 The trigger is `mousedown`

With jQuery Hook enabled:

* each card carries `cc11001100-jquery-mousedown-event-function`;
* the container `#dragList` carries `cc11001100-jquery-click-event-function`.

The container's click is a delegated decoy that only toggles selection. The report comes from the card's `mousedown`.

### 2.2 Follow the mousedown handler

```js
$('.drag-item').on('mousedown', function (event) {
    var id = $(this).attr('data-id');
    var pageY = event.pageY || 0;
    var dragTok = buildDragToken(id, pageY);
});

function buildDragToken(id, pageY) {
    return CryptoJS.HmacSHA256(id + '|' + pageY, 'drag-salt')
        .toString()
        .substring(0, 20);
}
```

The important part is `event.pageY`: it changes with the press position, so static reading cannot give you the value — observe it inside the handler.

## 3. Answer

```
dragTok = HmacSHA256(cardId + "|" + event.pageY, "drag-salt").slice(0, 20)
```

The `y` query parameter is itself the input, so you can recompute from it directly.

## 4. What this teaches

* Drag interactions usually start at `mousedown` / `mousemove` / `mouseup`, not click.
* Values from the event object (coordinates, buttons, timestamps) are a common anti-replay input.
* A delegated click on the container is not necessarily the target; confirm which callback actually fires the request.
