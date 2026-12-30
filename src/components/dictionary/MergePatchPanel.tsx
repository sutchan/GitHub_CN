'use client';
/**
 * 导入 / 合并 / 入库补丁（T24 导入导出 · T20 合并入库 UI）
 * @file src/components/dictionary/MergePatchPanel.tsx
 * @version 1.13.28
 * @description 粘贴或上传词典 JSON，解析后：① 生成合并结果（T24，供手动入库）；
 *   ② 一键生成「入库补丁」（T20，added / updated 分离），预览 diff 并可下载。
 *   遵循「本地优先·离线可用」：不写服务器词典文件，仅产出结果供用户入库到 src/dictionaries/。
 */
import { useRef, useState, type ChangeEvent } from 'react';
import {
  parseImportedDictionary,
  mergeDictionaries,
  buildDictionaryPatch,
  renderDiffPreview,
} from '@/lib/dictionary/dictionary-io';
import { downloadJson } from '@/lib/download-json';

interface MergePatchPanelProps {
  dictionary: Record<string, string>;
}

export default function MergePatchPanel({ dictionary }: MergePatchPanelProps) {
  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] = useState<{
    ok: boolean;
    count?: number;
    skipped?: number;
    error?: string;
  } | null>(null);
  const [patch, setPatch] = useState<{
    addedCount: number;
    updatedCount: number;
    preview: string;
    data: { added: Record<string, string>; updated: Record<string, string> };
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleImport() {
    const res = parseImportedDictionary(importText);
    setImportResult(
      res.ok
        ? { ok: true, count: res.count, skipped: res.skipped }
        : { ok: false, error: res.error },
    );
    setPatch(null);
  }
  function downloadMerge() {
    const res = parseImportedDictionary(importText);
    if (!res.ok || !res.data) return;
    downloadJson('dictionary-merged.json', mergeDictionaries(dictionary, res.data));
  }
  function generatePatch() {
    const res = parseImportedDictionary(importText);
    if (!res.ok || !res.data) {
      setImportResult(
        res.ok
          ? { ok: true, count: res.count, skipped: res.skipped }
          : { ok: false, error: res.error },
      );
      return;
    }
    const p = buildDictionaryPatch(dictionary, res.data);
    const addedCount = Object.keys(p.added).length;
    const updatedCount = Object.keys(p.updated).length;
    setPatch({
      addedCount,
      updatedCount,
      preview: renderDiffPreview(p),
      data: p,
    });
  }
  /** 文本变更时重置上一次解析结果与补丁，避免按钮可用却静默无响应 */
  function updateImportText(text: string) {
    setImportText(text);
    setImportResult(null);
    setPatch(null);
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => updateImportText(String(reader.result ?? ''));
    reader.readAsText(f);
  }

  return (
    <section id='dict-import' className='card' aria-labelledby='h-import'>
      <div className='card-head'>
        <h2 className='card-title' id='h-import'>
          导入 / 合并 / 入库补丁
        </h2>
      </div>
      <p className='card-desc'>
        粘贴或上传词典 JSON（扁平对象、[{'(key, value)'}] 或采集导出的{' '}
        {'{exportedAt, total, terms:[{text, status}]}'} 待补译清单）：缺译文的 terms 会被跳过，
        恒等译文与「待翻译: 」占位值不会入库或覆盖既有词条；不写服务器词典文件。
      </p>
      <div className='field-stack'>
        <label htmlFor='dict-import-text' className='sr-only'>
          导入词典文本
        </label>
        <textarea
          id='dict-import-text'
          className='field'
          rows={4}
          value={importText}
          onChange={(e) => updateImportText(e.target.value)}
          placeholder='{"Settings":"设置"}、[{"key":"Settings","value":"设置"}]；采集导出需先补译文'
        />
        <div className='btn-row'>
          <button id='dict-import-btn' type='button' className='btn' onClick={handleImport}>
            解析
          </button>
          <button
            id='dict-import-file'
            type='button'
            className='btn'
            onClick={() => fileRef.current?.click()}
          >
            选择文件
          </button>
          <button
            id='dict-merge-btn'
            type='button'
            className='btn'
            onClick={downloadMerge}
            disabled={!importResult?.ok}
          >
            下载合并结果
          </button>
          <button
            id='dict-patch-btn'
            type='button'
            className='btn btn-primary'
            onClick={generatePatch}
            disabled={!importResult?.ok}
          >
            生成入库补丁
          </button>
          <input
            ref={fileRef}
            type='file'
            accept='application/json,.json'
            onChange={onFile}
            hidden
          />
        </div>
      </div>

      {importResult &&
        (importResult.ok ? (
          <p className='dict-import-ok'>
            已解析 {importResult.count} 条
            {importResult.skipped ? `（已跳过 ${importResult.skipped} 条空值/占位/恒等译文）` : ''}
            ，可下载合并结果或生成入库补丁。
          </p>
        ) : (
          <p className='dict-error'>{importResult.error}</p>
        ))}

      {patch && (
        <div id='dict-patch-preview' className='patch-preview' aria-live='polite'>
          <p className='meta'>
            入库补丁：新增 <b>{patch.addedCount}</b> 条 · 更新 <b>{patch.updatedCount}</b> 条
          </p>
          <pre className='diff-block'>{patch.preview}</pre>
          <div className='btn-row'>
            <button
              id='dict-patch-dl'
              type='button'
              className='btn'
              onClick={() => downloadJson('dictionary-patch.json', patch.data)}
            >
              下载补丁
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
