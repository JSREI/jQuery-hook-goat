/**
 * 靶场代码混淆器。
 *
 * 目标不是"防破解"，而是还原真实逆向场景里常见的干扰：
 *  - 字符串常量被替换成 String.fromCodePoint(...)，无法直接搜索选择器或密钥；
 *  - 变量名被重命名为无意义的名字；
 *  - 注释被移除。
 *
 * 与 form-submit-sign/obfuscation.js 的思路一致，但做成可复用的构建工具。
 */

import {parse} from '@babel/parser';
import _generate from '@babel/generator';
import _traverse from '@babel/traverse';
import * as t from '@babel/types';

const generate = _generate.default || _generate;
const traverse = _traverse.default || _traverse;

const LETTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';

/**
 * 不要把源文件里已经声明的全局工具名改掉，否则运行时会找不到
 */
const KEEP_NAMES = new Set([
    '$',
    'jQuery',
    'window',
    'document',
    'CryptoJS',
    'event',
    'String',
    'Number',
    'JSON',
    'Math',
    'Date',
    'Object',
    'Array',
    'console',
    'btoa',
    'atob',
    'eval',
    'setTimeout',
    'clearTimeout',
]);

function randomName(random) {
    let name = 'v_';
    for (let i = 0; i < 8; i++) {
        name += LETTERS[Math.floor(random() * LETTERS.length)];
    }
    return name;
}

function createRandom(seed) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    let state = hash >>> 0 || 0x9e3779b9;
    return function () {
        state ^= state << 13;
        state >>>= 0;
        state ^= state >>> 17;
        state ^= state << 5;
        state >>>= 0;
        return state / 0x100000000;
    };
}

/**
 * 判断字符串字面值是否可以直接替换。对象字面量的 key、import 路径等必须保留。
 */
function isReplaceableString(path) {
    const parent = path.parent;
    if (!parent) {
        return false;
    }
    if (t.isObjectProperty(parent) && parent.key === path.node && !parent.computed) {
        return false;
    }
    if (t.isObjectMethod(parent) && parent.key === path.node && !parent.computed) {
        return false;
    }
    if (t.isClassProperty(parent) && parent.key === path.node && !parent.computed) {
        return false;
    }
    if (t.isImportDeclaration(parent) || t.isExportDeclaration(parent)) {
        return false;
    }
    return true;
}

/**
 * 把字符串字面值换成 String.fromCodePoint 调用
 */
function stringLiteralToCodePoint(value) {
    const codePoints = Array.from(value, char => char.codePointAt(0));
    return t.callExpression(
        t.memberExpression(t.identifier('String'), t.identifier('fromCodePoint')),
        codePoints.map(codePoint => t.numericLiteral(codePoint))
    );
}

/**
 * @param {string} source 原始源码
 * @param {string} seed 用于复现构建结果的种子（一般用靶场目录名）
 * @returns {string}
 */
export function obfuscate(source, seed) {
    const random = createRandom(seed);
    const ast = parse(source, {
        sourceType: 'script',
        allowReturnOutsideFunction: false,
    });

    // 1. 直接字符串字面值 -> String.fromCodePoint(...)
    traverse(ast, {
        StringLiteral(path) {
            if (!isReplaceableString(path)) {
                return;
            }
            path.replaceWith(stringLiteralToCodePoint(path.node.value));
        },
    });

    // 2. 变量名和函数名混淆
    traverse(ast, {
        VariableDeclarator(path) {
            const id = path.node.id;
            if (!t.isIdentifier(id) || KEEP_NAMES.has(id.name)) {
                return;
            }
            const newName = randomName(random);
            path.scope.rename(id.name, newName);
        },
        FunctionDeclaration(path) {
            const id = path.node.id;
            if (!id || KEEP_NAMES.has(id.name)) {
                return;
            }
            const newName = randomName(random);
            path.scope.rename(id.name, newName);
        },
    });

    return generate(ast, {
        comments: false,
        compact: false,
        minified: false,
        retainLines: false,
        jsescOption: {
            minimal: true,
        },
    }).code;
}
