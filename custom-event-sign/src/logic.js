/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个事件驱动的入库流程：
 *  - 点击按钮只做校验，然后 $btn.trigger('app:submit', [payload])；
 *  - 另一段监听 $(document).on('app:submit', fn) 收到后签名并请求。
 *
 * 逆向要点：
 *  - 按钮的 click 回调里没有哈希，只有 trigger；
 *  - 真正签名的是自定义事件 app:submit 的回调，属性名会把
 *    ":" 转义成 "app_submit"（hook 的 safeSymbol 只保留字母数字）；
 *  - 顺着 trigger 的事件名去 document 上找同名监听。
 */

(function () {
    var CUSTOM_SALT = 'appsubmit-salt';

    /**
     * sig = md5(序列号 + '|' + 固定盐) 前 16 位
     */
    function buildCustomSign(serial) {
        return CryptoJS.MD5(serial + '|' + CUSTOM_SALT).toString().substring(0, 16);
    }

    $(document).ready(function () {
        // 监听自定义事件：真正签名、发请求的地方
        $(document).on('app:submit', function (event, payload) {
            var serial = payload && payload.serial || $('#serial').val();
            var sig = buildCustomSign(serial);
            $('#customStatus').text('已上报 ' + serial + '，sig=' + sig);
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    serial: serial,
                    sig: sig
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });

        // 按钮只负责校验并派发自定义事件
        $('#submitBtn').on('click', function () {
            var serial = $('#serial').val();
            if (!serial) {
                $('#customStatus').text('序列号不能为空');
                return;
            }
            $('#customStatus').text('校验通过，派发 app:submit…');
            $(this).trigger('app:submit', [{serial: serial}]);
        });
    });
})();
