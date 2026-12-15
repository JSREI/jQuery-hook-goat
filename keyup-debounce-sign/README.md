简体中文 | [English](README_en.md)

# 防抖搜索签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

序列号查询由输入触发，但带 300ms 防抖：

```
GET /verify?serial=SN-8899&q=f975de46c1e2
```

目标：还原 `q`，并说明防抖对调试的影响。

# 二、分析过程

## 2.1 事件找对了，但请求“姗姗来迟”

用 jQuery Hook 刷新后：

```
#serial -> cc11001100-jquery-keyup-event-function
```

回调里第一眼看到的是 `clearTimeout` / `setTimeout`：

```js
$('#serial').on('keyup', function () {
    var serial = $(this).val();
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
        var q = CryptoJS.MD5(serial + '|' + 'keyup-salt').toString().substring(0, 12);
        $.ajax({ url: 'verify', data: { serial: serial, q: q } });
    }, 300);
});
```

如果你只在 `keyup` 事件断点里单步，会停在“设置定时器”那行，真正的请求在另一个宏任务里。处理办法：

1. 在 `setTimeout` 回调第一行打断点；
2. 或在 XHR 断点上看调用栈（栈里会有 timer 调用）；
3. 注意 `serial` 是**闭包捕获的当次输入值**。

## 2.2 连续输入只发一次

快速输入时，先前的定时器被 `clearTimeout` 清掉，只有最后一次输入触发请求。所以调试时“敲了很多键却只有一个请求”是正常的，不要误判。

# 三、答案速查

```
q = md5(serial + "|keyup-salt").slice(0, 12)
```

验算：

```js
CryptoJS.MD5('SN-8899|keyup-salt').toString().substring(0, 12)
// => "f975de46c1e2"
```

# 四、训练点

1. 事件点对了不代表调用栈就在眼前，防抖/节流会把真正逻辑推迟到定时器里；
2. 在定时器回调入口打断点，比在事件回调里瞎单步更高效；
3. 自动化验收必须等待防抖窗口结束（`wait` 500ms）再断言，并且可以断言“只发一次”。
