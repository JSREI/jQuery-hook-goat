简体中文 | English

# Native Listener Blind Spot Challenge Writeup

## 1. Objective

Clicking "login" sends:

```
GET /verify?username=alice&sig=2a95f315c230e77d
```

Goal: find the real source of `sig`.

## 2. Walkthrough

### 2.1 The hook gives a plausible-but-wrong answer

`#loginBtn` does carry:

```
cc11001100-jquery-click-event-function="cc11001100__click__1"
```

Following it shows only a status message — no crypto. **The hook only covers jQuery bindings; a native listener sends you in the wrong direction.**

### 2.2 Find the native listener

Any of these works:

1. DevTools → Elements → select the button → `Event Listeners` panel → expand `click`;
2. Temporarily wrap `EventTarget.prototype.addEventListener` in the console and reload;
3. Use an XHR breakpoint and read the call stack.

Recovered code:

```js
document.querySelector('#loginBtn').addEventListener('click', function () {
    var username = document.querySelector('#username').value;
    var password = document.querySelector('#password').value;
    var sig = CryptoJS.SHA256(username + ':' + password + '|' + 'native-salt').toString().substring(0, 16);
});
```

## 3. Answer

```
sig = sha256(username + ":" + password + "|native-salt").slice(0, 16)
```

For `alice` / `goat2024`: `2a95f315c230e77d`.

## 4. What this teaches

* A hook mark is not automatically the encryption entry — verify it touches the request.
* In mixed jQuery/native legacy projects, check `addEventListener` too.
* "One jQuery attribute but more than one behaviour" is a hint that a native listener is also registered.
