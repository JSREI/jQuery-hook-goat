/**
 * 生成用于混淆视听的死代码。
 *
 * 这些代码有几个约束：
 *  1. 必须可以在浏览器中安全执行，不能抛异常；
 *  2. 不能和靶场真实逻辑产生任何交互（选择器都指向不存在的元素）；
 *  3. 通过固定 seed 生成，保证每次构建产物一致，方便 diff。
 *
 * 真实逻辑就藏在这些看起来像业务代码的垃圾代码中间，逆向者需要通过
 * jQuery Hook 定位到元素上绑定的事件，而不是靠肉眼翻几万行代码。
 */

// xorshift32，固定种子，保证构建结果可复现
function createRandom(seed) {
    let state = seed >>> 0 || 0x9e3779b9;
    return function () {
        state ^= state << 13;
        state >>>= 0;
        state ^= state >>> 17;
        state ^= state << 5;
        state >>>= 0;
        return state / 0x100000000;
    };
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const CLASS_PREFIXES = ['x', 'goat', 'wrap', 'node', 'cell', 'block', 'frag', 'unit'];
const DATA_KEYS = ['data-k', 'data-t', 'data-c', 'data-id', 'data-tag'];
const DATA_VALUES = ['pending', 'done', 'cache', 'tmp', 'ready', 'idle'];

class NoiseBuilder {
    constructor(seed) {
        this.random = createRandom(seed);
        this.snippets = [];
    }

    randomString(length, alphabet = LETTERS) {
        let result = '';
        for (let i = 0; i < length; i++) {
            result += alphabet[Math.floor(this.random() * alphabet.length)];
        }
        return result;
    }

    randomId() {
        return this.randomString(4) + this.randomString(3, '0123456789');
    }

    pick(array) {
        return array[Math.floor(this.random() * array.length)];
    }

    /**
     * 和现有靶场风格一致的加权运算死代码，看起来像老业务代码里的临时变量
     */
    arithmeticBlock() {
        const n = Math.floor(this.random() * 100000);
        return `    (function () {
        var a${n} = 0, b${n} = 0, c${n} = 0;
        for (var j = 0; j < 10; j++) {
            a${n} += (b${n} += (c${n} += j)) - j;
            b${n} -= (c${n} -= (a${n} -= j)) + j;
            c${n} += (a${n} += (b${n} += j)) - j;
            if (a${n} == b${n} && b${n} == c${n}) {
                a${n} = b${n} = c${n} = 0;
            }
        }
    })();`;
    }

    /**
     * 对不存在的元素做一串 jQuery 链式调用，空集合上调用不会报错
     */
    jqueryChainBlock() {
        const id = this.randomId();
        const cls = this.pick(CLASS_PREFIXES) + this.randomString(5) + this.pick(['', '-item', '-box', '-cell']);
        const dataKey = this.pick(DATA_KEYS);
        const valueA = this.pick(DATA_VALUES);
        const valueB = this.pick(DATA_VALUES);
        return `    (function () {
        var $el = $(String.fromCharCode(35) + '${id}');
        $el.addClass('${cls}').removeClass('${cls}');
        $el.attr('${dataKey}', '${valueA}').attr('${dataKey}', '${valueB}');
        $el.data('${dataKey}', '${valueA}').data('${dataKey}', '');
        $el.animate({opacity: 1}, 0).animate({opacity: 1}, 0);
        $el.each(function () {
            var $this = $(this);
            var val = $this.data('${dataKey}');
            if (val === '${valueA}') {
                $this.data('${dataKey}', '');
            }
        });
    })();`;
    }

    /**
     * 往不存在的选择器上绑定事件。钩子脚本只会给真实存在的元素打标记，
     * 所以这些代码不会产生额外的元素属性，只会让人翻代码时多绕几圈。
     */
    fakeEventBlock() {
        const selector = this.pick([
            '.zz' + this.randomString(4),
            '#z' + this.randomId(),
            '.goat-' + this.randomString(5) + '-panel',
        ]);
        const event = this.pick(['click', 'change', 'keyup', 'focus', 'blur', 'mouseover']);
        const n = this.randomString(4);
        return `    (function () {
        var ${n} = 0;
        $('${selector}').on('${event}', function () {
            ${n} += 1;
            var $that = $(this);
            if (${n} > 3) {
                $that.removeClass('${this.randomString(4)}');
            }
        });
    })();`;
    }

    /**
     * 看起来像在做参数处理、实际上只操作局部变量的函数
     */
    fakeComputeBlock() {
        const name = 'fn_' + this.randomString(6);
        const key = this.randomString(5);
        return `    (function () {
        function ${name}(input) {
            var out = '';
            for (var i = 0; i < input.length; i++) {
                out += String.fromCharCode(input.charCodeAt(i) + 1);
            }
            return out;
        }
        var probe = ${name}('${key}');
        if (probe.length > 64) {
            window['${'noop_' + this.randomString(4)}'] = probe;
        }
    })();`;
    }

    build(blockCount) {
        for (let i = 0; i < blockCount; i++) {
            const roll = this.random();
            if (roll < 0.55) {
                this.snippets.push(this.arithmeticBlock());
            } else if (roll < 0.75) {
                this.snippets.push(this.jqueryChainBlock());
            } else if (roll < 0.9) {
                this.snippets.push(this.fakeEventBlock());
            } else {
                this.snippets.push(this.fakeComputeBlock());
            }
        }
        return this.snippets.join('\n\n');
    }
}

/**
 * @param {string} seed 用于复现构建结果的种子（一般用靶场目录名）
 * @param {number} blockCount 死代码块数量
 * @returns {string}
 */
export function generateNoise(seed, blockCount = 420) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return new NoiseBuilder(hash).build(blockCount);
}
