简体中文 | [English](README_en.md)

# 一次性令牌靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

首次点击“领取优惠券”会发出一次领取请求：

```
GET /verify?account=alice&ott=c3022d01e24859
```

目标：还原 `ott` 的生成逻辑，并解释为什么第二次点击没有请求。

# 二、分析过程

## 2.1 按钮上什么属性都没有

用 jQuery Hook 刷新后检查 `#claimBtn`：

```
（没有 cc11001100-jquery-click-event-function）
```

这不是 Hook 失效，而是 `.one()` 没有被 0.4 版 Hook 包装——它只包装了 `on` 和 click 等简写方法。

## 2.2 在请求上打断点

在 `XMLHttpRequest` 上打请求断点，点一次领取，调用栈会落到：

```js
$('#claimBtn').one('click', function () {
    var account = $('#account').val() || 'alice';
    claimCount += 1;
    var ott = CryptoJS.MD5(account + '|' + claimCount + '|' + 'one-salt').toString().substring(0, 14);
    $('#claimBtn').off('click');    // 领完主动解绑
});
```

两件事同时发生：

1. `one` 只执行一次，之后自动解绑；
2. 回调里又手动 `off('click')`。

所以第二次点击确实不会再发请求，看到“没反应”不要以为是脚本没跑。

# 三、答案速查

```
ott = md5(account + "|" + 第几次领取 + "|one-salt").slice(0, 14)
```

首次领取（count=1）：

```js
CryptoJS.MD5('alice|1|one-salt').toString().substring(0, 14)
// => "c3022d01e24859"
```

# 四、训练点

1. `.one()` / `.off()` 是 Hook 0.4 的盲区，属性面板看不到就换 XHR 断点；
2. “点一次有用、再点没用”通常意味着一次性绑定或主动解绑；
3. 一次性令牌常把“次数/序号”也混进哈希，还原时要留意变量来源。
