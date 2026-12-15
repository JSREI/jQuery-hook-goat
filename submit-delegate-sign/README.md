简体中文 | [English](README_en.md)

# 委托提交签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

点击任意一张入库单的“提交”，请求带一个 `sign`：

```
GET /verify?warehouse=WH-A&qty=12&sign=61878ad2b7c1f1f1
```

目标：还原 `sign`，并解释为什么表单上找不到事件属性。

# 二、分析过程

## 2.1 表单是动态生成的

三张入库单在 `$(document).ready` 里才拼进页面：

```js
$('#formHost').html(html);  // 三张 <form class="doc-form">
```

所以“每张表单单独绑定”的写法不现实，真实项目会委托到容器。

## 2.2 Hook 标记在容器上

```
#formHost            -> cc11001100-jquery-submit-event-function
#formHost form       -> 无
```

`on('submit', '.doc-form', fn)` 的标记永远落在 `this`，也就是 `#formHost`，子表单不会有属性。

```js
$('#formHost').on('submit', '.doc-form', function (event) {
    event.preventDefault();
    var $form = $(this);   // 委托回调里 this 才是具体表单
    var sign = CryptoJS.MD5(warehouse + '|' + qty + '|' + 'submit-salt').toString().substring(0, 16);
});
```

# 三、答案速查

```
sign = md5(仓库 + "|" + 数量 + "|submit-salt").slice(0, 16)
```

验算：

```js
CryptoJS.MD5('WH-A|12|submit-salt').toString().substring(0, 16)
// => "61878ad2b7c1f1f1"
```

# 四、训练点

1. submit 也能委托，且 submit 只会在表单上冒泡；
2. 动态内容 + 容器委托是老后台的典型组合，先找容器再找回调；
3. 委托回调里的 `this` 是触发元素，`event.target` 可能是更深层的子节点。
