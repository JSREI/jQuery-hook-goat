简体中文 | [English](README_en.md)

# 批量勾选汇总签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

勾选若干行后点击“汇总出库”，请求里带一个 `sum`：

```
GET /verify?rows=SKU-1|5;SKU-3|99&sum=e9d6d177ac6aeaf5
```

目标：还原 `rows` 汇总串的拼装规则和 `sum` 的算法。

# 二、分析过程

## 2.1 入口很普通，难点在数据流

`#sumBtn` 上有 `cc11001100-jquery-click-event-function`，跟进去：

```js
$('#sumBtn').on('click', function () {
    var result = buildSum($('.sku-check:checked'));
});

function buildSum($checks) {
    var parts = [];
    $checks.each(function () {
        parts.push($(this).attr('data-sku') + '|' + $(this).attr('data-qty'));
    });
    var raw = parts.join(';');
    return { raw: raw, sum: CryptoJS.MD5(raw + '|' + 'each-salt').toString().substring(0, 16) };
}
```

Hook 只帮你定位到入口，真正要还原的是回调内部的数据流：**哪些行参与、按什么顺序、怎么拼**。

## 2.2 顺序来自 DOM，不是点击顺序

`$('.sku-check:checked')` 按文档顺序返回元素，所以先勾 SKU-3 再勾 SKU-1，汇总串仍以 SKU-1 开头。这一点在“比对后端日志”时很容易出错。

# 三、答案速查

```
rows = 每行 "sku|qty" 用 ";" 连接（DOM 顺序）
sum  = md5(rows + "|each-salt").slice(0, 16)
```

验算：

```js
CryptoJS.MD5('SKU-1|5;SKU-3|99|each-salt').toString().substring(0, 16)
// => "e9d6d177ac6aeaf5"
```

# 四、训练点

1. Hook 负责“找到回调”，数据流还得自己单步读；
2. `:checked` / `each` 这类集合处理，要确认顺序与过滤条件；
3. 汇总型签名通常能把多个字段同时还原，比单字段更有排查价值。
