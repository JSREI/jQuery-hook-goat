/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个用"对象式 on"绑定提交事件的订单页：
 *  - $('#orderForm').on({ submit: handler }) 这种写法在业务代码里很常见；
 *  - 提交时用隐藏字段把 check 值附加到查询串上。
 *
 * 逆向要点（重要）：
 *  - jQuery Hook 0.4 的 $.fn.on Hook 只认第一个参数是字符串、后面跟函数的
 *    写法，对 on({submit: fn}) 这种对象字面式绑定无法识别，元素上不会留下
 *    属性——这是 hook 的已知盲区；
 *  - 因此需要换思路：在 Network 请求上打 XHR/fetch 断点看调用栈、
 *    或者在 Sources 里全局搜索 submit() / 表单 id / check 相关的常量。
 */

(function () {
    /**
     * 订单校验值：sha256(商品编号 + ':' + 数量) 取前 16 位大写
     */
    function buildCheck(pid, qty) {
        return CryptoJS.SHA256(pid + ':' + qty).toString().substring(0, 16).toUpperCase();
    }

    $(document).ready(function () {
        // 对象式绑定：hook 0.4 看不到这个回调
        $('#orderForm').on({
            submit: function (event) {
                event.preventDefault();
                var pid = $('#pid').val();
                var qty = $('#qty').val();
                var check = buildCheck(pid, qty);
                $('#orderForm').append($('<input>').attr({
                    type: 'hidden',
                    name: 'check',
                    value: check
                }));
                // 用 ajax 提交，方便在 Network 里观察完整的参数
                $('#orderStatus').text('正在提交订单：pid=' + pid + '，qty=' + qty + '，check=' + check);
                $.ajax({
                    url: 'verify',
                    type: 'GET',
                    data: {
                        pid: pid,
                        qty: qty,
                        check: check
                    },
                    dataType: 'json'
                }).fail(function () {
                    // 本地没有这个接口，请求失败即可，参数已经在 URL 上
                });
            }
        });
    });
})();
