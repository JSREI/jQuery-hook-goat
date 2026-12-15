简体中文 | [English](README_en.md)

# 命名空间事件签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)

# 一、靶场目标

页面是一个草稿编辑器，填写账号后点击"临时保存"，请求会带上 `account` 和 `sign` 两个参数。目标：

1. 找出 `sign` 的生成算法；
2. 解释为什么这个按钮上会出现**两个** click 相关的 hook 属性。

# 二、分析过程

## 2.1 用 jQuery Hook 检查按钮

开启 jQuery Hook 后刷新页面，检查 `#saveBtn`，会发现两个属性：

```
cc11001100-jquery-click_dot_goat-event-function="cc11001100__click_dot_goat__1"
cc11001100-jquery-click-event-function="cc11001100__click__1"
```

hook 会把事件名里的 `.` 转义成 `_dot_`，所以 `click.goat` 变成了 `click_dot_goat`。两个属性说明这个元素上绑了两个 click 事件：

- 一个是普通的 `click`（干扰项，只改状态文字）；
- 一个是带命名空间的 `click.goat`（真实目标）。

## 2.2 跟进真实回调

在 Console 里粘贴 `cc11001100__click_dot_goat__1`，单击内存地址跟进去，去掉混淆后：

```js
$('#saveBtn').on('click.goat', function (event) {
    var account = $('#account').val() || 'guest';
    var sign = signAccount(account, event.namespace || 'goat');
    // ...ajax 带上 account + sign
});

function signAccount(account, namespace) {
    var raw = account + ':' + namespace + ':' + 'ns-secret';
    return CryptoJS.MD5(raw).toString().substring(0, 16);
}
```

所以：

```
sign = MD5(account + ':' + event.namespace + ':' + 'ns-secret') 的前 16 位
```

## 2.3 这个靶场想训练什么

- 命名空间会体现在 hook 属性名里，是"该元素有多个同名事件"的强提示；
- 同一个元素上可以绑多个回调，排查时要逐个看；
- 回调里能拿到 `event.namespace`，有些系统会把它作为盐的一部分。

# 三、答案速查

`account = alice` 时：

```
MD5('alice:goat:ns-secret') = b73523c747c144bbab6b9d665ad8e81c
sign = b73523c747c144bb
```
