/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟一个同时支持"临时保存"和"正式提交"的表单：
 *  - 两个行为都绑在同一个按钮的 click 上，用命名空间区分；
 *  - 临时保存回调通过 event.namespace 判断自己是不是被命名空间触发；
 *  - 签名算法里把命名空间也算进 salt，这是比较少见但真实存在的写法。
 *
 * 逆向要点：
 *  - hook 会把事件名里的 "." 转义成 "_dot_"，属性名是
 *    cc11001100-jquery-click_dot_goat-event-function；
 *  - 元素上有两个 click 相关属性，说明该事件被绑定了两次。
 */

(function () {
    var NS_SECRET = 'ns-secret';

    /**
     * 生成的签名：md5(账号 + ':' + 命名空间 + ':' + 盐) 取前 16 位
     */
    function signAccount(account, namespace) {
        var raw = account + ':' + namespace + ':' + NS_SECRET;
        return CryptoJS.MD5(raw).toString().substring(0, 16);
    }

    $(document).ready(function () {
        // 这是一次"正式提交"，在页面里只是占位，不参与本靶场目标
        $('#saveBtn').on('click', function () {
            $('#nsStatus').text('正式提交被触发（本靶场不关心这个分支）');
        });

        // 带命名空间的临时保存：真实目标
        $('#saveBtn').on('click.goat', function (event) {
            var account = $('#account').val() || 'guest';
            var sign = signAccount(account, event.namespace || 'goat');
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    account: account,
                    sign: sign
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有这个接口，请求失败即可，参数已经在 URL 上
            });
            $('#nsStatus').text('临时保存：account=' + account + '，sign=' + sign);
        });
    });
})();
