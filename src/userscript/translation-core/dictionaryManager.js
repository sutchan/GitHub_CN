/**
 * 翻译词典管理模块
 * @file src/userscript/translation-core/dictionaryManager.js
 * @version 2.0.1
 * @date 2026-09-30
 * @author Sut
 * @description 管理翻译词典的加载和查询
 */

import { CONFIG } from '../config/index.js';
import {
  isTranslatableEntry,
  MAX_KEY_LENGTH_FOR_CASE_VARIANTS,
  MAX_PARTIAL_MATCH_TEXT_LENGTH,
} from '../../utils/entryRules.js';
import { mergeAllDictionaries } from '../../dictionaries/index.js';
import { CacheManager } from '../core/cacheManager.js';
import { Trie } from '../core/trie.js';
import { partialTranslator } from './partialTranslator.js';
import { translateByPattern } from './patternTranslations.js';
import { isIdentifierLikeText } from './identifierGuard.js';

/** 默认最大词典大小 */
const DEFAULT_MAX_DICT_SIZE = 2000;

/** 哈希表查词：原文 → 大小写变体 → 折叠空白后的单行文本 */
function lookupDictionaryHash(dictionaryHash, normalizedText) {
  let result = dictionaryHash.get(normalizedText);
  if (result == null && normalizedText.length <= MAX_KEY_LENGTH_FOR_CASE_VARIANTS) {
    const lower = normalizedText.toLowerCase();
    result = dictionaryHash.get(lower) || dictionaryHash.get(normalizedText.toUpperCase());
  }
  // 带换行/多空白的标题与段落：折叠空白后按单行词条再查一次
  if (result == null && /\n|\s{2,}/.test(normalizedText)) {
    const collapsed = normalizedText.replace(/\s+/g, ' ');
    result = dictionaryHash.get(collapsed) || dictionaryHash.get(collapsed.toLowerCase());
  }
  return result;
}

export const dictionaryManager = {
  dictionary: {},
  dictionaryHash: new Map(),
  dictionaryTrie: null,
  regexCache: new Map(),
  cacheManager: null,

  init() {
    try {
      let startTime;
      if (CONFIG.debugMode) {
        startTime = Date.now();
      }

      this.cacheManager = new CacheManager(
        CONFIG.performance?.maxDictSize || DEFAULT_MAX_DICT_SIZE,
      );
      this.dictionary = mergeAllDictionaries();
      this.dictionaryHash.clear();
      this.dictionaryTrie = new Trie();
      this.regexCache.clear();

      // 构建哈希表与 Trie 树：哈希用于精确查询，Trie 用于部分匹配
      Object.keys(this.dictionary).forEach((key) => {
        const value = this.dictionary[key];
        // 有效词条口径与工作台看板、导入校验共用 entry-rules：数字/对象值、
        // 空值与「待翻译: 」占位一律跳过，避免 startsWith 抛错清空整份词典
        if (isTranslatableEntry(key, value)) {
          // 原始键
          this.dictionaryHash.set(key, value);
          // 小写键（用于大小写不敏感匹配）
          if (key.length <= MAX_KEY_LENGTH_FOR_CASE_VARIANTS) {
            this.dictionaryHash.set(key.toLowerCase(), value);
            this.dictionaryHash.set(key.toUpperCase(), value);
          }
          this.dictionaryTrie.insert(key, value);
        }
      });

      if (CONFIG.debugMode) {
        console.log(`[GitHub 中文翻译] 词典初始化耗时: ${Date.now() - startTime}ms`);
        console.log(`[GitHub 中文翻译] 词典条目数量: ${Object.keys(this.dictionary).length}`);
        console.log(`[GitHub 中文翻译] 哈希表条目数量: ${this.dictionaryHash.size}`);
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 词典初始化失败:', error);
      this.dictionary = {};
      this.dictionaryHash.clear();
    }
  },

  getTranslatedText(text, exactOnly = false) {
    if (!text || typeof text !== 'string' || text.trim() === '') {
      return text;
    }

    const normalizedText = text.trim();
    const useCache = !exactOnly && CONFIG.performance?.enableTranslationCache;
    const allowPartial = !exactOnly && CONFIG.performance?.enablePartialMatch;

    // 检查最小文本长度
    if (normalizedText.length < (CONFIG.performance?.minTextLengthToTranslate || 3)) {
      return null;
    }

    // 检查缓存（属性精确查询不读写共享缓存，避免与部分匹配结果互相污染）
    if (useCache) {
      const cachedResult = this.cacheManager.getFromCache(normalizedText);
      if (cachedResult !== null) {
        return cachedResult;
      }
    }

    // 查询哈希表（原文 → 大小写变体 → 折叠空白后的单行文本；未命中统一按「无结果」处理）
    let result = lookupDictionaryHash(this.dictionaryHash, normalizedText);

    // 带变量的统计文案（「12,894 contributions in the last year」等）先走模板规则：
    // 这类句子词典无法整串收录，交给部分匹配又容易把单词拆错，必须在 Trie 之前拦下
    if (result == null) {
      result = translateByPattern(normalizedText);
    }

    // 精确匹配与模板均无结果时，按配置启用 Trie 部分匹配（上下文由本模块注入，避免循环依赖）
    // 但 owner/repo、连字符标识符与驼峰标识符只认整串精确匹配，避免把仓库名里的单词拆开翻
    if (
      result == null &&
      allowPartial &&
      !isIdentifierLikeText(normalizedText) &&
      normalizedText.length <= MAX_PARTIAL_MATCH_TEXT_LENGTH
    ) {
      result = partialTranslator.performPartialTranslation(normalizedText, true, {
        dictionary: this.dictionary,
        dictionaryTrie: this.dictionaryTrie,
        regexCache: this.regexCache,
      });
    }

    // 清理文本中的潜在危险内容
    if (result != null) {
      result = this.sanitizeText(result);
    }

    // 缓存结果（仅缓存有效字符串，避免写入 undefined/null）
    if (useCache && normalizedText.length <= (CONFIG.performance?.maxCachedTextLength || 100)) {
      if (result != null) {
        this.cacheManager.setToCache(normalizedText, result, false);
      }
    }

    return result == null ? null : result;
  },

  sanitizeText(text) {
    // 移除 HTML 标签
    let sanitizedText = text.replace(/<[^>]*>/g, '');
    // 移除事件处理器
    sanitizedText = sanitizedText.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
    // 移除危险协议
    sanitizedText = sanitizedText.replace(/javascript:/gi, '');
    sanitizedText = sanitizedText.replace(/data:/gi, '');
    sanitizedText = sanitizedText.replace(/vbscript:/gi, '');
    // 移除危险元素
    sanitizedText = sanitizedText.replace(/expression\([^)]*\)/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*script/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*iframe/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*object/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*embed/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*link/gi, '');
    sanitizedText = sanitizedText.replace(/<\s*style/gi, '');
    return sanitizedText;
  },

  updateDictionary(newDictionary) {
    try {
      Object.assign(this.dictionary, newDictionary);

      Object.keys(newDictionary).forEach((key) => {
        const value = newDictionary[key];
        // 与 init() 共用同一口径：非法值不得中断本批剩余词条的写入
        if (isTranslatableEntry(key, value)) {
          this.dictionaryHash.set(key, value);
          if (key.length <= MAX_KEY_LENGTH_FOR_CASE_VARIANTS) {
            this.dictionaryHash.set(key.toLowerCase(), value);
            this.dictionaryHash.set(key.toUpperCase(), value);
          }
          this.dictionaryTrie?.insert(key, value);
        }
      });

      if (CONFIG.debugMode) {
        console.log(
          `[GitHub 中文翻译] 词典已更新，新增/修改${Object.keys(newDictionary).length}个条目`,
        );
      }
    } catch (error) {
      console.error('[GitHub 中文翻译] 更新词典失败:', error);
    }
  },
};
