/**
 * 用户脚本头部模板与构建白名单常量
 * @file scripts/build/userscript-header.cjs
 * @description 从 build.cjs 拆出 UserScript 元数据模板与服务端专用孤立模块白名单。
 */

/** 允许游离于用户脚本入口之外的服务端专用模块白名单（相对 src/，POSIX 分隔） */
const ALLOWED_ORPHANS = new Set(['utils/logger.js', 'utils/tools/dictionaryStats.js']);

const USER_SCRIPT_HEADER = `// ==UserScript==
// @name         GitHub 汉化插件（离线词典·不动机翻）
// @name:en      GitHub Chinese Localizer
// @namespace    https://github.com/sutchan/GitHub_CN
// @version      {VERSION}
// @description  GitHub 界面汉化油猴脚本：内置离线本地词典，翻译过程零网络请求，只翻界面与 README 术语，代码块、仓库名、用户名、提交信息保持原文；跟随 SPA 路由与懒加载内容，带可拖动配置面板。
// @description:en  Offline local dictionary that localizes the GitHub UI into Simplified Chinese; code blocks, repo names and commit messages stay original. Follows SPA navigation and lazy-loaded content; includes a draggable configuration panel.
// @author       Sut
// @compatible   chrome
// @compatible   edge
// @compatible   firefox
// @compatible   safari
// @match        https://github.com/*
// @match        https://docs.github.com/*
// @grant        unsafeWindow
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @connect      raw.githubusercontent.com
// @connect      github.com
// @run-at       document-idle
// @noframes
// @updateURL    https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js
// @downloadURL  https://raw.githubusercontent.com/sutchan/GitHub_CN/main/build/GitHub_zh-cn.user.js
// @license      GPL-2.0
// @homepage     https://github.com/sutchan/GitHub_CN
// ==/UserScript==

(function() {
'use strict';
`;

const USER_SCRIPT_FOOTER = `})();
`;

module.exports = { USER_SCRIPT_HEADER, USER_SCRIPT_FOOTER, ALLOWED_ORPHANS };
