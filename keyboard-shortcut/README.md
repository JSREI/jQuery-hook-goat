简体中文 | [English](README_en.md)

# 键盘快捷键登录靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)

# 一、靶场目标

页面是一个"终端登录"界面，**没有登录按钮**。用户名 `alice`、密码 `goat2024`，在密码框里按回车会发出一个 POST 请求：

```json
{"username": "alice", "digest": "9582c46a47554236c6552682"}
```

目标：找出 `digest` 的计算方式。

# 二、分析过程

## 2.1 触发点不是 click

没有按钮可以点，说明触发点是键盘事件。按回车后再看 Network，请求确实发出去了，说明事件类型很可能是 `keydown` 或 `keypress`。

## 2.2 检查输入框

用 jQuery Hook 刷新页面，检查密码框 `#password`：

```
cc11001100-jquery-keydown-event-function="cc11001100__keydown__1"
cc11001100-jquery-focus-event-function="cc11001100__focus__1"
```

看到两个属性：一个 `focus`（干扰项，只改边框颜色），一个 `keydown`（真实入口）。**关键是属性名里的事件类型是 `keydown` 而不是 `click`。**

## 2.3 跟进回调

在 Console 里粘贴 `cc11001100__keydown__1` 跟进去：

```js
$('#password').on('keydown', function (event) {
    if (event.keyCode !== 13) {
        return;
    }
    event.preventDefault();
    var username = $('#username').val() || 'alice';
    var password = $('#password').val() || '';
    var digest = CryptoJS.SHA256(username + ':' + password).toString().substring(0, 24);
    // ...POST username + digest
});
```

所以：

```
digest = SHA256(username + ':' + password) 的前 24 位
```

## 2.4 这个靶场想训练什么

- hook 支持的不只是 click，`keydown`、`keyup`、`focus`、`change` 等都会被标记；
- "没有按钮"的页面先想想键盘事件；
- 一个元素上多个属性时，按**事件类型**区分哪个是目标。

# 三、答案速查

```
SHA256('alice:goat2024') = 9582c46a47554236c6552682... (前 24 位)
```
