简体中文 | [English](README_en.md)

# 下拉选项变更签名靶场 Writeup

目录：

* [一、靶场目标](#一、靶场目标)
* [二、分析过程](#二、分析过程)
* [三、答案速查](#三、答案速查)
* [四、训练点](#四、训练点)

# 一、靶场目标

切换“目标仓库”下拉框后，页面会立刻发出一次预览请求：

```
GET /verify?warehouse=WH-B&qty=24&tok=2d2bf86e67ba
```

目标：找出 `tok` 的生成逻辑。注意它并不只依赖仓库编号。

# 二、分析过程

## 2.1 触发点是 change

点击按钮不会发请求，真正的触发是下拉框的值发生变化。用 jQuery Hook 刷新页面后，检查 `#warehouse`：

```
cc11001100-jquery-change-event-function="cc11001100__change__1"
cc11001100-jquery-mousedown-event-function="cc11001100__mousedown__1"
```

这里有两个属性，要分清哪个才是加密入口：

* `change` 的回调在值变化时执行，是真实的签名逻辑；
* `mousedown` 的回调只是把下拉框描了个边，是干扰项。

把 `cc11001100__change__1` 粘贴到控制台回车，跟进去。

## 2.2 还原算法

```js
function buildTransferToken(warehouse, qty) {
    return CryptoJS.MD5(warehouse + '|' + qty + '|' + 'transfer-salt')
        .toString()
        .substring(0, 12);
}
```

被混淆后字符串会变成 `String.fromCodePoint(...)`，但拼接顺序不变，还原时按字面顺序读即可。

# 三、答案速查

```
tok = md5(仓库编号 + "|" + 数量 + "|transfer-salt").slice(0, 12)
```

验算：

```js
CryptoJS.MD5('WH-B|24|transfer-salt').toString().substring(0, 12)
// => "2d2bf86e67ba"
```

# 四、训练点

1. 触发点未必是 click，表单控件的 `change` 是常见入口；
2. 同一元素上有多个事件属性时，要逐个跟进去看哪个碰了请求参数；
3. 签名常常把“看起来无关”的相邻字段（这里是数量）也混进输入。
