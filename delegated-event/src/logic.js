/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个 2010 年代后台系统：商品/记录列表通过事件委托统一处理点击，
 * 点击时用记录编号生成 token 随请求带到后端。
 *
 * 逆向要点：
 *  - 按钮元素本身没有任何 jQuery 事件属性；
 *  - 需要往上看父容器 #itemList，hook 属性打在委托的容器上；
 *  - 容器上绑定的回调是"负责分发"的总函数，真正的加密逻辑就在里面。
 */

(function () {
    var DELEGATE_SECRET = 'jq-goat-delegate-key';

    /**
     * 用记录编号生成校验 token，模拟常见的是 HmacSHA256(编号, 固定盐)
     */
    function buildToken(code) {
        return CryptoJS.HmacSHA256(code, DELEGATE_SECRET).toString().substring(0, 20);
    }

    $(document).ready(function () {
        // 典型的事件委托写法：父容器负责监听，子项点击后冒泡上来
        $('#itemList').delegate('.item-btn', 'click', function () {
            var $btn = $(this);
            var code = $btn.attr('data-code');
            var token = buildToken(code);
            $btn.prop('disabled', true);
            $btn.addClass('loading');
            $('#listStatus').text('正在校验 ' + code + ' ...');
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    code: code,
                    token: token
                },
                dataType: 'json'
            }).done(function (resp) {
                $('#listStatus').text((resp && resp.msg) || '校验完成');
            }).fail(function () {
                $('#listStatus').text('请求已发出：code=' + code + '，token=' + token);
            });
        });
    });
})();
