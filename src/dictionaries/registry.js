/**
 * 词典分册清单（唯一来源）
 * @file src/dictionaries/registry.js
 * @description 所有词典分册在此登记：构建合并、覆盖率看板、门禁脚本共用同一份清单，
 *   避免「新增分册忘记接入」与「门禁按另一份名单校验」两类漂移。
 *   数组顺序即合并顺序，新增分册必须登记在此，并遵守 docs/coding-style.md §词典归属规则。
 */
import { navDictionary } from './common/nav.js';
import { repoDictionary } from './common/repo.js';
import { prDictionary } from './common/pr.js';
import { issueDictionary } from './common/issue.js';
import { miscOrganizationDictionary } from './common/miscOrganization.js';
import { miscMarketingDictionary } from './common/miscMarketing.js';
import { miscActionsDictionary } from './common/miscActions.js';
import { repoUiDictionary } from './common/repoUi.js';
import { profileActivityDictionary } from './common/profileActivity.js';
import { marketingFooterDictionary } from './common/marketingFooter.js';
import { exploreDictionary } from './explore.js';
import { marketplaceDictionary } from './marketplace.js';
import { docsSiteDictionary } from './docsSite.js';
import { marketingPagesDictionary } from './marketingPages.js';
import { pricingCopilotDictionary } from './pricingCopilot.js';
import { pricingFeaturesDictionary } from './pricingFeatures.js';
import { copilotPageDictionary } from './copilotPage.js';
import { settingsProfileDictionary } from './settingsProfile.js';
import { settingsPreferencesDictionary } from './settingsPreferences.js';
import { settingsSecurityDictionary } from './settingsSecurity.js';
import { settingsBillingDictionary } from './settingsBilling.js';
import { settingsWorkspaceDictionary } from './settingsWorkspace.js';
import { settingsDeveloperDictionary } from './settingsDeveloper.js';
import { securityPagesDictionary } from './securityPages.js';
import { repoSettingsDictionary } from './repoSettings.js';
import { repoSettingsProtectionDictionary } from './repoSettingsProtection.js';
import { repoSettingsAutomationDictionary } from './repoSettingsAutomation.js';
import { repoSettingsPagesDictionary } from './repoSettingsPages.js';

/**
 * @typedef {{ group: 'common'|'page', name: string, dict: Record<string, string> }} DictionaryPart
 */

/** @type {DictionaryPart[]} 顺序即合并顺序 */
export const DICTIONARY_PARTS = [
  { group: 'common', name: 'nav', dict: navDictionary },
  { group: 'common', name: 'repo', dict: repoDictionary },
  { group: 'common', name: 'pr', dict: prDictionary },
  { group: 'common', name: 'issue', dict: issueDictionary },
  { group: 'common', name: 'miscOrganization', dict: miscOrganizationDictionary },
  { group: 'common', name: 'miscMarketing', dict: miscMarketingDictionary },
  { group: 'common', name: 'miscActions', dict: miscActionsDictionary },
  { group: 'common', name: 'repoUi', dict: repoUiDictionary },
  { group: 'common', name: 'profileActivity', dict: profileActivityDictionary },
  { group: 'common', name: 'marketingFooter', dict: marketingFooterDictionary },
  { group: 'page', name: 'explore', dict: exploreDictionary },
  { group: 'page', name: 'marketplace', dict: marketplaceDictionary },
  { group: 'page', name: 'docsSite', dict: docsSiteDictionary },
  { group: 'page', name: 'marketingPages', dict: marketingPagesDictionary },
  { group: 'page', name: 'pricingCopilot', dict: pricingCopilotDictionary },
  { group: 'page', name: 'pricingFeatures', dict: pricingFeaturesDictionary },
  { group: 'page', name: 'copilotPage', dict: copilotPageDictionary },
  { group: 'page', name: 'settingsProfile', dict: settingsProfileDictionary },
  { group: 'page', name: 'settingsPreferences', dict: settingsPreferencesDictionary },
  { group: 'page', name: 'settingsSecurity', dict: settingsSecurityDictionary },
  { group: 'page', name: 'settingsBilling', dict: settingsBillingDictionary },
  { group: 'page', name: 'settingsWorkspace', dict: settingsWorkspaceDictionary },
  { group: 'page', name: 'settingsDeveloper', dict: settingsDeveloperDictionary },
  { group: 'page', name: 'securityPages', dict: securityPagesDictionary },
  { group: 'page', name: 'repoSettings', dict: repoSettingsDictionary },
  { group: 'page', name: 'repoSettingsProtection', dict: repoSettingsProtectionDictionary },
  { group: 'page', name: 'repoSettingsAutomation', dict: repoSettingsAutomationDictionary },
  { group: 'page', name: 'repoSettingsPages', dict: repoSettingsPagesDictionary },
];

/** 全站通用分册（跨页面复用，不含页面专有文案） */
export const COMMON_PARTS = DICTIONARY_PARTS.filter((part) => part.group === 'common');

/** 页面专有分册 */
export const PAGE_PARTS = DICTIONARY_PARTS.filter((part) => part.group === 'page');

/**
 * 按清单顺序合并若干分册
 * @param {DictionaryPart[]} parts - 分册清单
 * @returns {Record<string, string>} 合并后的词典
 */
export function mergeParts(parts) {
  return Object.assign({}, ...parts.map((part) => part.dict));
}
