/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟两步提交流程：点"完成"后，用 $('#confirmBtn').trigger('click') 推进到
 * 隐藏的"确认提交"，请求与签名都发生在第二段回调里。
 *
 * 逆向要点：
 *  - 用户手动触发的是 #finishBtn，但请求来自 #confirmBtn；
 *  - 两个按钮上都有 click 属性，需要顺着 #finishBtn 回调往下读，找到 trigger；
 *  - 也可以给 XHR/fetch 打断点，看调用栈落在哪个回调。
 */

(function () {
    var CHAIN_SALT = 'trigger-salt';

    /**
     * chain = sha256(工单号 + '|' + 固定盐) 前 18 位
     */
    function buildChain(ticket) {
        return CryptoJS.SHA256(ticket + '|' + CHAIN_SALT).toString().substring(0, 18);
    }

    $(document).ready(function () {
        // 第二段：隐藏的确认提交，真正发请求
        $('#confirmBtn').on('click', function () {
            var ticket = $('#ticket').val() || '0';
            var chain = buildChain(ticket);
            $('#chainStatus').text('已提交工单 ' + ticket + '，chain=' + chain);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    ticket: ticket,
                    step: 'confirm',
                    chain: chain
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });

        // 第一段：用户点的"完成"，只负责推进流程
        $('#finishBtn').on('click', function () {
            $('#chainStatus').text('流程推进到确认提交…');
            $('#confirmBtn').trigger('click');
        });
    });
})();
