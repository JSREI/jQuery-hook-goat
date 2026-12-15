/**
 * 靶场真实逻辑（构建时会被混淆并混入大量干扰代码）。
 *
 * 模拟优惠券领取：用 .one('click') 绑定一次性领取，领取成功后通过 .off 解绑。
 *
 * 逆向要点：
 *  - .one 不会被 0.4 版 hook 包装，按钮上不会有 click 属性——这是盲区；
 *  - 领取一次后事件被 off 掉，再点不会有请求，容易误判为"逻辑没跑"；
 *  - 需要在首次点击的请求上打断点，或者搜索 .one(。
 */

(function () {
    var ONE_SALT = 'one-salt';
    var claimCount = 0;

    /**
     * ott = md5(账号 + '|' + 领取次数 + '|' + 固定盐) 前 14 位
     */
    function buildOneTimeToken(account, count) {
        return CryptoJS.MD5(account + '|' + count + '|' + ONE_SALT).toString().substring(0, 14);
    }

    $(document).ready(function () {
        // 一次性绑定：hook 0.4 看不到 one
        $('#claimBtn').one('click', function () {
            var account = $('#account').val() || 'alice';
            claimCount += 1;
            var ott = buildOneTimeToken(account, claimCount);
            $('#oneStatus').text('已领取，ott=' + ott + '（该按钮已解绑）');
            // 领取后主动解绑，模拟真实的一次性核销
            $('#claimBtn').off('click');
            $.ajax({
                url: 'verify',
                type: 'GET',
                data: {
                    account: account,
                    ott: ott
                },
                dataType: 'json'
            }).fail(function () {
                // 本地没有该接口
            });
        });
    });
})();
