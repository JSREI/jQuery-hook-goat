/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个统一签名层：用 $.ajaxPrefilter 在每个请求发出前给 data 追加 sign。
 *
 * 逆向要点：
 *  - 业务回调里完全看不到加密代码，hook 也会标记 click，但那是干扰；
 *  - 真正的签名挂在全局 ajaxPrefilter 上，hook 0.4 没有包装它；
 *  - 需要从 XHR/fetch 断点往上翻调用栈，或者搜索 ajaxPrefilter。
 */

(function () {
    var GLOBAL_SALT = 'global-ajax-salt';

    // 全局预处理器：给所有 ajax 的 data 追加 sign
    $.ajaxPrefilter(function (options, originalOptions) {
        var data = options.data || '';
        if (typeof data === 'string' && data.indexOf('sign=') !== -1) {
            return;
        }
        var withSalt = data + '&global-ajax-salt';
        var sign = CryptoJS.MD5(withSalt).toString().substring(0, 16);
        options.data = data + '&sign=' + sign;
    });

    $(document).ready(function () {
        $('#loginBtn').on('click', function () {
            var username = $('#username').val() || 'alice';
            var password = $('#password').val() || 'goat2024';
            $('#globalStatus').text('正在登录：' + username);
            $.ajax({
                url: 'verify',
                type: 'POST',
                data: 'username=' + username + '&password=' + password,
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
