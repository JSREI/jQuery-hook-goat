简体中文 | [English](README_en.md)

# 自定义事件签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、document 级监听的 Hook 盲区](#四、document-级监听的-hook-盲区)

# 一、靶场目标

点击“提交”后请求带一个 `sig`：

```
GET /verify?serial=SN-42&sig=80096fc3b9554a4c
```

目标：还原 `sig`，并说明为什么签名代码不在按钮的回调里。

# 二、分析过程

## 2.1 按钮回调只做转发

`#submitBtn` 上有 `cc11001100-jquery-click-event-function`，跟进只有校验和派发：

```js
$('#submitBtn').on('click', function () {
    $('#customStatus').text('校验通过，派发 app:submit…');
    $(this).trigger('app:submit', [{serial: serial}]);
});
```

没有任何哈希。`sig` 在另一个监听里，监听对象是 `$(document)`：

```js
$(document).on('app:submit', function (event, payload) {
    var sig = CryptoJS.MD5(payload.serial + '|' + 'appsubmit-salt').toString().substring(0, 16);
});
```

## 2.2 为什么属性面板里找不到它

按习惯去看 `html` / `body` 的属性，会发现**什么都没有**。原因是：

* `$(document)` 对应的 `this[0]` 是 Document 节点（nodeType 9），不是元素；
* jQuery 的 `attr` setter 遇到非元素节点会静默跳过；
* hook 虽然算出了全局变量，但 `domObject.attr(...)` 没有生效。

另一个细节：事件名 `app:submit` 经过 hook 的 `safeSymbol()` 时，只保留字母数字，
冒号被直接**丢弃**而不是替换，所以全局变量叫 `cc11001100__appsubmit__1`。

替代定位线索：

1. 在 Console 里搜索 `cc11001100__appsubmit`；
2. 对 XHR 打断点看调用栈，会落到 `$.fn.on` 包装层上方的自定义事件回调；
3. 全局搜索 `trigger('app:submit'`。

# 三、答案速查

```
sig = md5(serial + "|appsubmit-salt").slice(0, 16)
```

验算：

```js
CryptoJS.MD5('SN-42|appsubmit-salt').toString().substring(0, 16)
// => "80096fc3b9554a4c"
```

# 四、document 级监听的 Hook 盲区

这是一个值得记住的规律：**事件委托到 `document` / `window` 时，hook 的属性一定写不出来**。

- `$(document)`：不是元素节点，`attr` 静默失败；
- `$(window)`：同样不是元素节点。

此时只能靠全局变量名（`cc11001100__<事件名>__<序号>`）或断点兜底。`tools/probe-hook.mjs`
已经把这条行为固化成断言，hook 若修复会先报警。
