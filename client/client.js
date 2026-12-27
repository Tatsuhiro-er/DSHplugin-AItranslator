/* Browser half of dsh-translation-suite: the AI Translator sidebar panel.
 * Self-contained bundle for the DSH client ModuleLoader; no build step needed. */
window.__ModuleLoader__.load({
  id: 'dsh-translation-suite',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback } = React;

    const NS = 'dsh-translation-suite';
    const PANEL_ID = 'ai-translator';
    const MAX_TEXT = 20000;
    const MODELS_ROUTE = '/ai-translator/api/models';
    const TRANSLATE_ROUTE = '/ai-translator/api/translate';
    const PROVIDERS_ROUTE = '/ai-translator/api/providers';
    const PROVIDERS_DELETE_ROUTE = '/ai-translator/api/providers/delete';
    const PROVIDERS_DISCOVER_ROUTE = '/ai-translator/api/providers/discover';
    const MODEL_STORAGE_KEY = 'dsh-translation-suite/ai-translator/model-v1';

    const zh = {
      nav: 'AI Translator',
      title: 'AI Translator',
      subtitle: '专业翻译工作台 · 通用直译、新闻意译、方言俚语与垂直领域',
      uiLanguage: '界面语言',
      langZhTitle: '切换到中文界面',
      langEnTitle: '切换到英文界面',
      modelLabel: '翻译模型',
      modelDefault: 'DeepSeek Harness（默认）',
      modelDefaultNamed: 'DeepSeek Harness（默认）· {name}',
      modelDefaultEmpty: 'DeepSeek Harness（默认，当前未设置模型）',
      modelLoading: '正在读取模型列表…',
      modelRefresh: '刷新模型列表',
      modelHint: '默认使用 DeepSeek Harness 内置模型服务；也可在「API 接入」中添加其他服务商。API 密钥不会发送到浏览器。',
      modelError: '模型列表读取失败：{error}',
      modelSaved: '已保存的模型（列表暂不可用）',
      sourceLabel: '源语言',
      targetLabel: '目标语言',
      autoDetect: '自动识别',
      otherLanguage: '其他语言…',
      customTargetLabel: '目标语言名称',
      customTargetPlaceholder: '例如：繁體中文、Tiếng Việt…',
      swap: '交换语言',
      swapUnavailable: '交换语言需要先选定具体的源语言与目标语言',
      modeLabel: '翻译模式',
      mode_general: '通用直译',
      mode_news: '新闻意译',
      mode_dialect: '方言俚语',
      mode_domain: '垂直领域',
      modeDesc_general: '信息、逻辑、语气与格式忠实，不是逐词死译',
      modeDesc_news: '事实准确第一，按目标语新闻写作习惯重组表达',
      modeDesc_dialect: '保留口语感与语用功能，俚语脏话按强度处理',
      modeDesc_domain: '按专业领域的术语与格式规范翻译',
      domainHintLabel: '领域',
      domainHintPlaceholder: '例如：科技、法律、日常表达（可选）',
      mediaTypeLabel: '媒体类型',
      mediaTypePlaceholder: '例如：通讯社、财经媒体、科技资讯（可选）',
      sceneLabel: '场景',
      scenePlaceholder: '例如：朋友闲聊、直播弹幕、家庭对话（可选）',
      relationshipLabel: '人物关系',
      relationshipPlaceholder: '例如：闺蜜、父子、上下级（可选）',
      glossaryLabel: '术语表',
      glossaryPlaceholder: '每行一条：原文=译文（可选）',
      styleNotesLabel: '风格补充',
      styleNotesPlaceholder: '补充语气、受众、口音等要求（可选）',
      domainLabel: '专业领域',
      domain_tech: '科技',
      domain_academic: '学术',
      domain_news: '新闻媒体',
      domain_music: '音乐',
      domain_medical: '医学',
      domain_legal: '法律',
      domain_game: '游戏',
      domain_finance: '金融',
      domain_novel: '小说',
      domain_ecommerce: '电商',
      domain_design: '设计',
      inputLabel: '原文',
      inputPlaceholder: '粘贴或输入要翻译的文本…\n\nCtrl / ⌘ + Enter 快速翻译',
      charCount: '{count} / {max} 字',
      clear: '清空',
      translate: '开始翻译',
      translating: '正在翻译…',
      outputLabel: '译文',
      outputEmptyTitle: '译文会显示在这里',
      outputEmptyHint: '选择模式与语言，然后点击「开始翻译」',
      copy: '复制',
      copied: '已复制',
      copyFailed: '复制失败，请手动选择文本复制',
      errorTitle: '翻译失败',
      panelErrorTitle: '翻译面板显示异常',
      panelErrorHint: '可能是浏览器翻译或扩展修改了页面。点下方按钮重建面板，或刷新页面后重试。',
      panelErrorReload: '重建面板',
      resultModel: '由 {model} 生成',
      disclaimer: 'AI 翻译可能存在偏差，正式场合请核对术语与事实。',
      warningTitle: '提示',
      errEmpty: '请先输入要翻译的文本',
      errTooLong: '文本超过 {max} 字，请分段翻译',
      errCustomTarget: '请填写目标语言名称',
      status401: 'DSH 访问校验未通过，请刷新页面并重新登录',
      status403: '没有权限访问翻译服务',
      status503: '翻译服务暂不可用，请确认 DSH 已启动并刷新页面',
      status400: '请求未通过 DSH 校验（HTTP 400），请刷新页面后重试',
      status404: '接口不存在（HTTP 404），请确认 DSH 与插件版本匹配',
      status429: '请求过于频繁（HTTP 429），请稍后重试',
      statusGeneric: '请求失败（HTTP {status}）',
      networkError: '无法连接翻译服务：{error}',
      outputPlaceholderHint: '支持日中互译、英语及其他常见语言',
      apiSettings: 'API 接入',
      apiSettingsTitle: '外部模型服务（可选）',
      apiSettingsDesc: '默认使用 DeepSeek Harness 内置模型翻译。需要其他服务商时，选择服务商、填写 API Key 并从列表选择模型即可。',
      apiClose: '收起',
      apiLoading: '正在读取 API 配置…',
      apiLoadError: 'API 配置读取失败：{error}',
      apiDefaultTitle: 'DeepSeek Harness（默认）',
      apiDefaultDesc: '无需 API Key：翻译模型保持默认时，直接调用 DSH 内置的模型服务（跟随 DSH 默认模型）。',
      apiEmpty: '尚未配置其他服务商；默认已可使用 DeepSeek Harness。',
      apiAdd: '添加其他服务商',
      apiEdit: '编辑',
      apiDelete: '删除',
      apiModelsCount: '{count} 个模型',
      apiKeyBadge: '已保存密钥 {hint}',
      apiKeyNone: '未设置密钥',
      apiKeyNotice: 'API Key 只保存在本机 DSH 的凭据存储中；浏览器只会看到是否已保存和末四位提示，译文请求由 Host 端发出。',
      apiFormAdd: '连接其他服务商',
      apiFormEdit: '编辑服务商连接',
      apiPreset: '服务商',
      apiPresetHint: '选择服务商即可，名称、协议与 Base URL 会自动填写；高级选项中可修改。',
      apiName: '服务名称',
      apiNamePlaceholder: '例如：我的 DeepSeek',
      apiProtocol: '接口协议',
      apiProtocol_openai: 'OpenAI 兼容（Chat Completions）',
      apiProtocol_anthropic: 'Anthropic Messages',
      apiProtocol_gemini: 'Google Gemini 原生',
      apiProtocolShort_openai: 'OpenAI 兼容',
      apiProtocolShort_anthropic: 'Anthropic',
      apiProtocolShort_gemini: 'Gemini',
      apiBaseUrl: 'Base URL',
      apiBaseUrlPlaceholder: 'https://api.example.com/v1',
      apiKeyLabel: 'API Key',
      apiKeyPlaceholder: '粘贴 API Key（Ollama / LM Studio 本机服务可留空）',
      apiKeyPlaceholderEdit: '留空表示不修改已保存的密钥',
      apiKeySavedHint: '当前已保存密钥：{hint}',
      apiClearKey: '清除已保存的密钥',
      apiModelLabel: '模型',
      apiModelPlaceholder: '填写 API Key 后获取模型列表',
      apiModelPick: '请选择模型',
      apiModelCustom: '手动填写模型 ID…',
      apiModelCustomLabel: '自定义模型 ID',
      apiModelCustomPlaceholder: '例如：gpt-4o-mini',
      apiModelHint: '填写 API Key 后会自动获取模型列表；也可点击「获取模型列表」。列表不可用时可手动填写模型 ID。',
      apiModelRequired: '请从列表中选择一个模型，或手动填写模型 ID',
      apiKeyFirst: '请先填写 API Key，再获取模型列表',
      apiKeyGet: '获取 {provider} 的 API Key ↗',
      apiKeySteps: '获取步骤：打开服务商控制台并登录 → 找到「API Keys / 密钥管理」→ 创建新的 Key → 复制并粘贴到上方输入框。',
      apiKeyLocal: '本机模型无需 API Key：先在 Ollama / LM Studio 中启动本地服务并加载模型，然后点击「获取模型列表」。',
      apiKeyOptional: '若自建服务未开启鉴权，可留空 API Key；否则请填写服务端配置的密钥。',
      apiCustomTitle: '自定义大模型怎么添加？',
      apiCustomStep1: '确认服务商提供兼容接口：OpenAI 兼容（Chat Completions）、Anthropic Messages 或 Google Gemini 原生。',
      apiCustomStep2: '准备 API Key 和接口地址（Base URL）。Base URL 通常以 /v1 结尾，不要填写 /chat/completions 等完整对话路径。',
      apiCustomStep3: '在「服务商」选择「自定义 OpenAI 兼容 API」；若使用 Anthropic / Gemini 协议，展开「高级选项」切换协议并填写对应 Base URL。',
      apiCustomStep4: '填好 API Key 后点击「获取模型列表」；若服务商不支持列出模型，选择「手动填写模型 ID…」，填写服务商文档中的模型 ID（如 gpt-4o-mini、deepseek-chat）。',
      apiCustomStep5: '点击「保存」，插件会自动切换到该模型；之后可直接在翻译页的模型下拉中切换。',
      apiCustomExampleTitle: '地址示例',
      apiCustomExample: 'OpenAI 兼容：https://api.example.com/v1 · Anthropic：https://api.anthropic.com · Gemini：https://generativelanguage.googleapis.com/v1beta · 本机 Ollama：http://localhost:11434/v1',
      apiNoModels: '没有获取到模型，请稍后重试或手动填写模型 ID',
      apiAdvanced: '高级选项（服务名称、协议、Base URL）',
      apiDiscover: '获取模型列表',
      apiDiscovering: '正在获取模型…',
      apiDiscoverOk: '已获取 {count} 个模型，请从上方列表选择。',
      apiSaving: '正在保存…',
      apiSave: '保存',
      apiCancel: '取消',
      apiSaved: '已保存「{name}」',
      apiDeleted: '已删除「{name}」',
      apiDeleteConfirm: '确定删除「{name}」及其保存的 API Key 吗？',
      apiRequired: '请填写服务名称、Base URL，并至少填写或获取一个模型 ID',
      apiRequiredBasic: '请先填写服务名称、协议与 Base URL（可在高级选项中修改）',
      externalGroup: '{name} · 外部 API',
    };

    const en = {
      nav: 'AI Translator',
      title: 'AI Translator',
      subtitle: 'Professional translation workspace · faithful general, news, dialect & slang, and domains',
      uiLanguage: 'Interface language',
      langZhTitle: 'Switch to Chinese',
      langEnTitle: 'Switch to English',
      modelLabel: 'Model',
      modelDefault: 'DeepSeek Harness (default)',
      modelDefaultNamed: 'DeepSeek Harness (default) · {name}',
      modelDefaultEmpty: 'DeepSeek Harness (default, no model set)',
      modelLoading: 'Loading models…',
      modelRefresh: 'Refresh model list',
      modelHint: 'Uses the built-in DeepSeek Harness model service by default. Add other providers under “API connections”. API keys never reach the browser.',
      modelError: 'Failed to load models: {error}',
      modelSaved: 'Saved model (list unavailable)',
      sourceLabel: 'Source language',
      targetLabel: 'Target language',
      autoDetect: 'Auto detect',
      otherLanguage: 'Other language…',
      customTargetLabel: 'Target language name',
      customTargetPlaceholder: 'e.g. Traditional Chinese, Tiếng Việt…',
      swap: 'Swap languages',
      swapUnavailable: 'Choose a specific source and target language before swapping',
      modeLabel: 'Mode',
      mode_general: 'General (faithful)',
      mode_news: 'News (sense-for-sense)',
      mode_dialect: 'Dialect & slang',
      mode_domain: 'Domain',
      modeDesc_general: 'Faithful to information, logic, tone and format — not word-for-word',
      modeDesc_news: 'Facts first, rewritten in natural target-language news style',
      modeDesc_dialect: 'Keeps spoken feel and pragmatic function; slang and profanity keep their strength',
      modeDesc_domain: 'Terminology and format rules for a professional domain',
      domainHintLabel: 'Field',
      domainHintPlaceholder: 'e.g. technology, law, everyday speech (optional)',
      mediaTypeLabel: 'Media type',
      mediaTypePlaceholder: 'e.g. wire service, financial media, tech news (optional)',
      sceneLabel: 'Scene',
      scenePlaceholder: 'e.g. friends chatting, live comments, family talk (optional)',
      relationshipLabel: 'Relationship',
      relationshipPlaceholder: 'e.g. best friends, parent and child, boss and employee (optional)',
      glossaryLabel: 'Glossary',
      glossaryPlaceholder: 'One per line: source=target (optional)',
      styleNotesLabel: 'Style notes',
      styleNotesPlaceholder: 'Extra tone, audience, or accent notes (optional)',
      domainLabel: 'Domain',
      domain_tech: 'Technology',
      domain_academic: 'Academic',
      domain_news: 'News & media',
      domain_music: 'Music',
      domain_medical: 'Medical',
      domain_legal: 'Legal',
      domain_game: 'Games',
      domain_finance: 'Finance',
      domain_novel: 'Fiction',
      domain_ecommerce: 'E-commerce',
      domain_design: 'Design',
      inputLabel: 'Source text',
      inputPlaceholder: 'Paste or type the text to translate…\n\nPress Ctrl / ⌘ + Enter to translate',
      charCount: '{count} / {max} chars',
      clear: 'Clear',
      translate: 'Translate',
      translating: 'Translating…',
      outputLabel: 'Translation',
      outputEmptyTitle: 'Your translation will appear here',
      outputEmptyHint: 'Pick a mode and languages, then press Translate',
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Copy failed — select the text and copy manually',
      errorTitle: 'Translation failed',
      panelErrorTitle: 'Translation panel display error',
      panelErrorHint: 'A browser translation or extension may have modified the page. Rebuild the panel below, or refresh the page and try again.',
      panelErrorReload: 'Rebuild panel',
      resultModel: 'Generated by {model}',
      disclaimer: 'AI translations can be wrong. Verify terminology and facts before formal use.',
      warningTitle: 'Notice',
      errEmpty: 'Enter some text to translate first',
      errTooLong: 'The text exceeds {max} characters. Please split it into smaller parts.',
      errCustomTarget: 'Enter the target language name',
      status401: 'DSH access check failed. Refresh the page and sign in again.',
      status403: 'You do not have permission to use the translation service',
      status503: 'The translation service is unavailable. Make sure DSH is running and refresh.',
      status400: 'DSH rejected the request (HTTP 400). Refresh the page and try again.',
      status404: 'Endpoint not found (HTTP 404). Make sure DSH and the plugin versions match.',
      status429: 'Too many requests (HTTP 429). Please try again later.',
      statusGeneric: 'Request failed (HTTP {status})',
      networkError: 'Could not reach the translation service: {error}',
      outputPlaceholderHint: 'Works with Japanese ↔ Chinese, English and other common languages',
      apiSettings: 'API connections',
      apiSettingsTitle: 'External model services (optional)',
      apiSettingsDesc: 'DeepSeek Harness translates with its built-in model service by default. For another provider, pick the provider, enter your API key, and choose a model from the list.',
      apiClose: 'Collapse',
      apiLoading: 'Loading API settings…',
      apiLoadError: 'Failed to load API settings: {error}',
      apiDefaultTitle: 'DeepSeek Harness (default)',
      apiDefaultDesc: 'No API key needed: while the translation model stays on default, translations use the built-in DSH model service (following the DSH default model).',
      apiEmpty: 'No other providers configured yet. DeepSeek Harness is already available by default.',
      apiAdd: 'Add provider',
      apiEdit: 'Edit',
      apiDelete: 'Delete',
      apiModelsCount: '{count} models',
      apiKeyBadge: 'Key saved {hint}',
      apiKeyNone: 'No API key',
      apiKeyNotice: 'API keys are stored only in this local DSH credential store. The browser sees whether a key is saved and the last four characters; translation requests are made by the Host.',
      apiFormAdd: 'Connect another provider',
      apiFormEdit: 'Edit provider connection',
      apiPreset: 'Provider',
      apiPresetHint: 'Pick a provider and the name, protocol, and base URL are filled in automatically; adjust them under Advanced if needed.',
      apiName: 'Service name',
      apiNamePlaceholder: 'e.g. My DeepSeek',
      apiProtocol: 'API protocol',
      apiProtocol_openai: 'OpenAI-compatible (Chat Completions)',
      apiProtocol_anthropic: 'Anthropic Messages',
      apiProtocol_gemini: 'Google Gemini native',
      apiProtocolShort_openai: 'OpenAI-compatible',
      apiProtocolShort_anthropic: 'Anthropic',
      apiProtocolShort_gemini: 'Gemini',
      apiBaseUrl: 'Base URL',
      apiBaseUrlPlaceholder: 'https://api.example.com/v1',
      apiKeyLabel: 'API key',
      apiKeyPlaceholder: 'Paste an API key (leave empty for local Ollama / LM Studio)',
      apiKeyPlaceholderEdit: 'Leave empty to keep the saved key',
      apiKeySavedHint: 'Saved key: {hint}',
      apiClearKey: 'Clear the saved key',
      apiModelLabel: 'Model',
      apiModelPlaceholder: 'Enter an API key to load models',
      apiModelPick: 'Choose a model',
      apiModelCustom: 'Enter a model ID manually…',
      apiModelCustomLabel: 'Custom model ID',
      apiModelCustomPlaceholder: 'e.g. gpt-4o-mini',
      apiModelHint: 'The model list loads automatically after you enter an API key; you can also click “Load models”. If the list is unavailable, enter a model ID manually.',
      apiModelRequired: 'Select a model from the list or enter a model ID',
      apiKeyFirst: 'Enter an API key before loading models',
      apiKeyGet: 'Get an API key for {provider} ↗',
      apiKeySteps: 'How: open the provider console and sign in → find “API Keys” → create a new key → copy and paste it above.',
      apiKeyLocal: 'Local models need no API key: start the local Ollama / LM Studio server and load a model, then click “Discover models”.',
      apiKeyOptional: 'Leave the API key empty if your self-hosted service does not require authentication; otherwise enter the key configured on the server.',
      apiCustomTitle: 'How do I add a custom model?',
      apiCustomStep1: 'Check that the provider offers a compatible API: OpenAI-compatible (Chat Completions), Anthropic Messages, or Google Gemini native.',
      apiCustomStep2: 'Get the API key and the Base URL. The Base URL usually ends with /v1 — do not paste the full /chat/completions path.',
      apiCustomStep3: 'Pick “Custom OpenAI-compatible API” under Provider; for Anthropic or Gemini APIs, open Advanced, switch the protocol, and enter the matching Base URL.',
      apiCustomStep4: 'After entering the API key, click “Discover models”. If the provider cannot list models, choose “Enter a model ID manually…” and type an ID from its docs (e.g. gpt-4o-mini, deepseek-chat).',
      apiCustomStep5: 'Click Save; the plugin switches to that model automatically. You can switch models anytime from the model dropdown on the Translate page.',
      apiCustomExampleTitle: 'Base URL examples',
      apiCustomExample: 'OpenAI-compatible: https://api.example.com/v1 · Anthropic: https://api.anthropic.com · Gemini: https://generativelanguage.googleapis.com/v1beta · Local Ollama: http://localhost:11434/v1',
      apiNoModels: 'No models were returned. Try again later or enter a model ID manually.',
      apiAdvanced: 'Advanced (name, protocol, base URL)',
      apiDiscover: 'Discover models',
      apiDiscovering: 'Fetching models…',
      apiDiscoverOk: 'Found {count} models — choose one above.',
      apiSaving: 'Saving…',
      apiSave: 'Save',
      apiCancel: 'Cancel',
      apiSaved: 'Saved “{name}”',
      apiDeleted: 'Deleted “{name}”',
      apiDeleteConfirm: 'Delete “{name}” and its saved API key?',
      apiRequired: 'Enter a service name, base URL, and at least one model ID',
      apiRequiredBasic: 'Enter a service name, protocol, and base URL first (under Advanced)',
      externalGroup: '{name} · External API',
    };

    const MODES = ['general', 'news', 'dialect', 'domain'];
    const DOMAINS = ['tech', 'academic', 'news', 'music', 'medical', 'legal', 'game', 'finance', 'novel', 'ecommerce', 'design'];
    const LANGUAGES = [
      { id: 'zh', label: '简体中文' },
      { id: 'ja', label: '日本語' },
      { id: 'en', label: 'English' },
      { id: 'ko', label: '한국어' },
      { id: 'fr', label: 'Français' },
      { id: 'de', label: 'Deutsch' },
      { id: 'es', label: 'Español' },
      { id: 'ru', label: 'Русский' },
    ];

    const EMPTY_FORM = {
      text: '',
      output: '',
      outputModel: '',
      warnings: [],
      sourceLang: 'auto',
      targetLang: 'zh',
      targetOther: '',
      mode: 'general',
      domain: 'tech',
      domainHint: '',
      glossary: '',
      styleNotes: '',
      mediaType: '',
      scene: '',
      relationship: '',
      modelKey: '',
    };
    // Survives panel unmounts within this page session; intentionally not written to disk.
    let draft = { ...EMPTY_FORM };

    const STYLE = `
.ait-root{height:100%;min-height:0;min-width:0;overflow-y:auto;box-sizing:border-box;color:var(--dsw-alias-label-primary,#1f2328);background:
radial-gradient(1100px 480px at 8% -12%,rgba(13,148,136,.13),transparent 60%),
radial-gradient(900px 420px at 100% -8%,rgba(37,99,235,.09),transparent 55%),
var(--dsw-alias-bg-base,#f7f8fa);}
.ait-root *,.ait-root *::before,.ait-root *::after{box-sizing:border-box;}
.ait-root button,.ait-root select,.ait-root input,.ait-root textarea{font-family:inherit;}
.ait-shell{width:100%;max-width:1180px;margin:0 auto;padding:24px 24px 36px;display:flex;flex-direction:column;gap:16px;}
.ait-topbar{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;flex-wrap:wrap;}
.ait-brand{display:flex;align-items:center;gap:14px;min-width:250px;}
.ait-logo{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#0f766e,#0d9488 55%,#2563eb);box-shadow:0 8px 22px rgba(15,118,110,.25);flex:none;}
.ait-title{margin:0;font-size:24px;line-height:1.2;font-weight:700;letter-spacing:-.01em;}
.ait-subtitle{margin:5px 0 0;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#5b6470);}
.ait-topright{display:flex;align-items:flex-start;justify-content:flex-end;gap:10px;flex:1 1 470px;min-width:0;}
.ait-modelbox{display:flex;flex-direction:column;gap:6px;flex:1 1 280px;min-width:230px;max-width:460px;}
.ait-langswitch{display:inline-flex;align-items:center;justify-content:center;gap:1px;flex:none;height:38px;padding:3px 4px;border:1px solid var(--dsw-alias-border-l2,#e0e4ea);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);}
.ait-langbtn{height:30px;min-width:32px;padding:0 7px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#5b6470);font-size:11.5px;font-weight:700;letter-spacing:.04em;line-height:1;cursor:pointer;transition:background .15s,color .15s;}
.ait-langbtn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));color:var(--dsw-alias-label-primary,#1f2328);}
.ait-langbtn[aria-pressed="true"],.ait-langbtn[aria-pressed="true"]:hover{background:var(--dsw-alias-brand-primary,#0f766e);color:var(--dsw-alias-label-primary-foreground,#fff);}
.ait-langsep{padding:0 1px;color:var(--dsw-alias-label-tertiary,#98a2b3);font-size:11.5px;line-height:1;user-select:none;}
.ait-modelrow{display:flex;align-items:center;gap:8px;}
.ait-modellabel{font-size:12px;white-space:nowrap;color:var(--dsw-alias-label-secondary,#5b6470);}
.ait-modelsel{flex:1;min-width:0;}
.ait-modelhint{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#98a2b3);overflow-wrap:anywhere;}
.ait-modelhint.is-error{color:var(--dsw-alias-state-error-primary,#b42318);}
.ait-select,.ait-input{height:38px;border:1px solid var(--dsw-alias-border-l2,#e0e4ea);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1f2328);padding:0 10px;font-size:13px;line-height:1.2;outline:none;min-width:0;}
.ait-select{padding-right:28px;appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238a94a3' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 9px center;}
.ait-input::placeholder,.ait-textarea::placeholder{color:var(--dsw-alias-label-tertiary,#98a2b3);}
.ait-input:focus-visible,.ait-select:focus-visible{outline:2px solid var(--dsw-alias-border-focus,var(--dsw-alias-brand-primary,#0f766e));outline-offset:1px;}
.ait-controls{background:var(--dsw-alias-bg-layer-1,#fff);border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:12px;box-shadow:0 1px 2px rgba(16,24,40,.04);}
.ait-langrow{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;}
.ait-field{display:flex;flex-direction:column;gap:6px;flex:1 1 180px;min-width:0;}
.ait-fieldlabel{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary,#5b6470);}
.ait-swap{flex:none;width:38px;height:38px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2,#e0e4ea);background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-secondary,#5b6470);display:grid;place-items:center;cursor:pointer;}
.ait-swap:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));color:var(--dsw-alias-label-primary,#1f2328);}
.ait-swap:disabled{opacity:.4;cursor:not-allowed;}
.ait-modes{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
.ait-modelabel{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary,#5b6470);white-space:nowrap;}
.ait-chip{border:1px solid var(--dsw-alias-border-l2,#e0e4ea);background:transparent;color:var(--dsw-alias-label-secondary,#5b6470);border-radius:999px;padding:7px 14px;font-size:13px;line-height:1.2;cursor:pointer;white-space:nowrap;min-height:32px;transition:background .15s,border-color .15s,color .15s;}
.ait-chip:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));}
.ait-chip[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary,#0f766e);color:var(--dsw-alias-brand-primary,#0f766e);background:var(--dsw-alias-bg-layer-2,#f5f7f9);font-weight:600;}
.ait-modedesc{margin:-4px 0 0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#98a2b3);}
.ait-options{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;}
.ait-options .ait-field{flex:1 1 170px;}
.ait-options .ait-field.is-wide{flex:2 1 240px;}
.ait-options .ait-field.is-full{flex:1 1 100%;}
.ait-notes{width:100%;min-height:64px;border:1px solid var(--dsw-alias-border-l2,#e0e4ea);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1f2328);padding:9px 10px;font-size:12.5px;line-height:1.55;resize:vertical;outline:none;}
.ait-notes::placeholder{color:var(--dsw-alias-label-tertiary,#98a2b3);}
.ait-notes:focus-visible{outline:2px solid var(--dsw-alias-border-focus,var(--dsw-alias-brand-primary,#0f766e));outline-offset:1px;}
.ait-workspace{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:stretch;}
.ait-card{background:var(--dsw-alias-bg-layer-1,#fff);border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:16px;display:flex;flex-direction:column;min-width:0;min-height:330px;overflow:hidden;box-shadow:0 8px 24px rgba(16,24,40,.04);transition:border-color .15s;}
.ait-card:focus-within{border-color:var(--dsw-alias-border-focus,var(--dsw-alias-brand-primary,#0f766e));}
.ait-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 15px;border-bottom:1px solid var(--dsw-alias-border-l2,#edf0f3);min-height:48px;}
.ait-card-title{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;letter-spacing:.02em;}
.ait-dot{width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-brand-primary,#0f766e);flex:none;}
.ait-card-actions{display:flex;align-items:center;gap:6px;}
.ait-textbtn{border:0;background:transparent;color:var(--dsw-alias-label-secondary,#5b6470);font-size:12.5px;padding:6px 8px;border-radius:8px;cursor:pointer;min-height:30px;}
.ait-textbtn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));color:var(--dsw-alias-label-primary,#1f2328);}
.ait-textbtn:disabled{opacity:.45;cursor:not-allowed;}
.ait-textbtn.is-copied{color:var(--dsw-alias-state-success-primary,#067647);}
.ait-iconbtn{width:34px;height:34px;border:1px solid var(--dsw-alias-border-l2,#e0e4ea);border-radius:9px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-secondary,#5b6470);display:grid;place-items:center;cursor:pointer;flex:none;}
.ait-iconbtn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));color:var(--dsw-alias-label-primary,#1f2328);}
.ait-iconbtn:disabled{opacity:.5;cursor:not-allowed;}
.ait-textarea{flex:1 1 auto;width:100%;min-height:270px;border:0;outline:none;resize:vertical;background:transparent;color:var(--dsw-alias-label-primary,#1f2328);padding:16px;font-size:15px;line-height:1.75;}
.ait-inputfoot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-top:1px solid var(--dsw-alias-border-l2,#edf0f3);background:var(--dsw-alias-bg-layer-1,#fff);}
.ait-count{font-size:12px;color:var(--dsw-alias-label-tertiary,#98a2b3);font-variant-numeric:tabular-nums;}
.ait-count.is-over{color:var(--dsw-alias-state-error-primary,#b42318);font-weight:600;}
.ait-inputbuttons{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.ait-primary{border:0;border-radius:11px;padding:10px 20px;min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--dsw-alias-button-primary-fill,#0f766e);color:var(--dsw-alias-label-primary-foreground,#fff);font-size:13.5px;font-weight:600;cursor:pointer;line-height:1.2;box-shadow:0 4px 12px rgba(15,118,110,.18);}
.ait-primary:hover:not(:disabled){filter:brightness(1.06);}
.ait-primary:disabled{opacity:.6;cursor:not-allowed;}
.ait-spinner{width:15px;height:15px;border-radius:50%;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;animation:ait-spin .8s linear infinite;flex:none;}
@keyframes ait-spin{to{transform:rotate(360deg);}}
.ait-output{flex:1 1 auto;display:flex;flex-direction:column;min-height:270px;padding:16px;overflow:auto;}
.ait-output-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit;font-size:15px;line-height:1.85;color:var(--dsw-alias-label-primary,#1f2328);user-select:text;}
.ait-output-text.is-loading{opacity:.5;}
.ait-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:7px;color:var(--dsw-alias-label-tertiary,#98a2b3);padding:28px 16px;}
.ait-empty-icon{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:var(--dsw-alias-bg-layer-2,#f4f6f8);color:var(--dsw-alias-label-tertiary,#98a2b3);margin-bottom:3px;}
.ait-empty-title{font-size:14px;font-weight:600;color:var(--dsw-alias-label-secondary,#5b6470);}
.ait-empty-hint{font-size:12.5px;line-height:1.6;}
.ait-warnings{margin:0;padding:8px 15px;border-bottom:1px solid var(--dsw-alias-border-l2,#edf0f3);font-size:12.5px;line-height:1.5;color:var(--dsw-alias-state-warn-primary,#b54708);background:var(--dsw-alias-state-warn-tertiary,rgba(245,158,11,.08));}
.ait-error{border:1px solid var(--dsw-alias-state-error-primary,#d92d20);border-radius:12px;padding:11px 14px;display:flex;align-items:flex-start;gap:10px;color:var(--dsw-alias-state-error-primary,#b42318);background:var(--dsw-alias-bg-layer-1,#fff);font-size:13px;line-height:1.55;}
.ait-error-body{min-width:0;overflow-wrap:anywhere;}
.ait-error-title{font-weight:700;margin-bottom:2px;}
.ait-error-hint{margin:6px 0 10px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#98a2b3);}
.ait-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:0 2px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#98a2b3);}
.ait-footer-model{color:var(--dsw-alias-label-secondary,#5b6470);}
.ait-modelfoot{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;flex-wrap:wrap;}
.ait-modelfoot .ait-modelhint{flex:1 1 180px;}
.ait-apilink{flex:none;border:1px solid var(--dsw-alias-border-l2,#e0e4ea);border-radius:8px;padding:5px 10px;min-height:28px;font-size:11.5px;font-weight:600;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-secondary,#5b6470);cursor:pointer;white-space:nowrap;}
.ait-apilink:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));color:var(--dsw-alias-label-primary,#1f2328);}
.ait-apilink[aria-expanded="true"]{border-color:var(--dsw-alias-brand-primary,#0f766e);color:var(--dsw-alias-brand-primary,#0f766e);}
.ait-apipanel{background:var(--dsw-alias-bg-layer-1,#fff);border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:12px;box-shadow:0 1px 2px rgba(16,24,40,.04);}
.ait-apipanel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}
.ait-apipanel-title{margin:0;font-size:15px;font-weight:700;line-height:1.3;}
.ait-apipanel-desc{margin:4px 0 0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5b6470);}
.ait-apidefault{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:12px;background:var(--dsw-alias-bg-layer-2,#f7f8fa);}
.ait-apidefault-title{font-size:12.5px;font-weight:700;color:var(--dsw-alias-label-primary,#1f2328);}
.ait-apidefault-desc{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#5b6470);}
.ait-apikeyhelp{display:flex;flex-direction:column;gap:3px;}
.ait-link{color:var(--dsw-alias-brand-primary,#0f766e);font-weight:600;text-decoration:none;word-break:break-all;}
.ait-link:hover{text-decoration:underline;}
.ait-apihelp{border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary,#5b6470);}
.ait-apihelp summary{cursor:pointer;font-weight:700;color:var(--dsw-alias-label-primary,#1f2328);}
.ait-apihelp ol{margin:8px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:4px;}
.ait-apihelp-example{margin-top:8px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l2,#e5e7eb);font-size:11.5px;color:var(--dsw-alias-label-tertiary,#98a2b3);overflow-wrap:anywhere;}
.ait-apimodelrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
.ait-apimodelrow .ait-select{flex:1 1 200px;min-width:0;}
.ait-apilist{display:flex;flex-direction:column;gap:8px;}
.ait-apiprovider{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:12px;background:var(--dsw-alias-bg-layer-2,#f7f8fa);}
.ait-apiprovider-info{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:4px;}
.ait-apiprovider-name{font-size:13px;font-weight:700;color:var(--dsw-alias-label-primary,#1f2328);overflow-wrap:anywhere;}
.ait-apiprovider-meta{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#98a2b3);overflow-wrap:anywhere;}
.ait-apiprovider-badges{display:flex;gap:6px;flex-wrap:wrap;align-items:center;}
.ait-badge{display:inline-flex;align-items:center;border-radius:999px;padding:2px 8px;font-size:11px;line-height:1.4;background:var(--dsw-alias-bg-layer-1,#fff);border:1px solid var(--dsw-alias-border-l2,#e0e4ea);color:var(--dsw-alias-label-secondary,#5b6470);max-width:100%;overflow-wrap:anywhere;}
.ait-badge.is-key{color:var(--dsw-alias-state-success-primary,#067647);border-color:currentColor;}
.ait-apiprovider-actions{display:flex;gap:6px;align-items:center;flex:none;flex-wrap:wrap;}
.ait-btn{border:1px solid var(--dsw-alias-border-l2,#e0e4ea);background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1f2328);border-radius:9px;min-height:32px;padding:6px 12px;font-size:12.5px;line-height:1.2;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;}
.ait-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04));}
.ait-btn:disabled{opacity:.5;cursor:not-allowed;}
.ait-btn.is-primary{background:var(--dsw-alias-button-primary-fill,#0f766e);color:var(--dsw-alias-label-primary-foreground,#fff);border-color:transparent;font-weight:600;}
.ait-btn.is-primary:hover:not(:disabled){filter:brightness(1.06);background:var(--dsw-alias-button-primary-fill,#0f766e);}
.ait-btn.is-danger{color:var(--dsw-alias-state-error-primary,#b42318);}
.ait-emptyline{border:1px dashed var(--dsw-alias-border-l2,#d7dce2);border-radius:12px;padding:14px;font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-tertiary,#98a2b3);text-align:center;}
.ait-apiform{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;border:1px solid var(--dsw-alias-border-l2,#e5e7eb);border-radius:12px;padding:12px;background:var(--dsw-alias-bg-layer-1,#fff);}
.ait-apiform .ait-field{flex:none;min-width:0;}
.ait-apiform .ait-span2{grid-column:1 / -1;}
.ait-apiform-title{grid-column:1 / -1;margin:0;font-size:13px;font-weight:700;}
.ait-apifieldhint{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-tertiary,#98a2b3);}
.ait-apiformfoot{grid-column:1 / -1;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}
.ait-apimessage{font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary,#5b6470);overflow-wrap:anywhere;margin:0;}
.ait-apimessage.is-error{color:var(--dsw-alias-state-error-primary,#b42318);}
.ait-apimessage.is-ok{color:var(--dsw-alias-state-success-primary,#067647);}
.ait-apipanel .ait-error{font-size:12.5px;padding:9px 12px;}
.ait-apiactions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
.ait-checkbox{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary,#5b6470);cursor:pointer;}
.ait-root button:focus-visible{outline:2px solid var(--dsw-alias-border-focus,var(--dsw-alias-brand-primary,#0f766e));outline-offset:2px;}
@media (prefers-reduced-motion:reduce){.ait-spinner{animation:none;}.ait-chip,.ait-card,.ait-langbtn{transition:none;}}
@media (max-width:880px){
  .ait-shell{padding:18px 14px 28px;gap:14px;}
  .ait-workspace{grid-template-columns:minmax(0,1fr);}
  .ait-card{min-height:0;}
  .ait-textarea,.ait-output{min-height:200px;}
  .ait-title{font-size:22px;}
  .ait-topright{flex:1 1 100%;width:100%;}
  .ait-modelbox{max-width:none;width:auto;}
}
@media (max-width:560px){
  .ait-shell{padding:14px 10px 24px;gap:12px;}
  .ait-brand{gap:11px;min-width:0;}
  .ait-logo{width:40px;height:40px;border-radius:12px;}
  .ait-title{font-size:20px;}
  .ait-subtitle{font-size:12px;}
  .ait-topright{flex-wrap:wrap;gap:8px;}
  .ait-langswitch{order:-1;}
  .ait-modelbox{flex-basis:100%;width:100%;}
  .ait-controls{padding:12px;border-radius:14px;gap:10px;}
  .ait-langrow{gap:8px;}
  .ait-field{flex-basis:100%;}
  .ait-swap{width:100%;height:36px;}
  .ait-modes{flex-wrap:nowrap;overflow-x:auto;padding-bottom:3px;-webkit-overflow-scrolling:touch;justify-content:flex-start;}
  .ait-chip{flex:none;padding:8px 13px;}
  .ait-options .ait-field,.ait-options .ait-field.is-wide{flex:1 1 100%;}
  .ait-card{border-radius:14px;}
  .ait-card-head{padding:10px 13px;}
  .ait-textarea,.ait-output{padding:13px;font-size:14.5px;min-height:170px;line-height:1.75;}
  .ait-inputfoot{padding:10px 12px;}
  .ait-inputbuttons{width:100%;justify-content:flex-end;}
  .ait-primary{flex:1;min-width:140px;}
  .ait-footer{flex-direction:column;align-items:flex-start;gap:4px;}
  .ait-modelfoot{flex-direction:column;align-items:stretch;}
  .ait-modelfoot .ait-modelhint{flex:none;}
  .ait-apilink{align-self:flex-start;}
  .ait-apipanel{padding:12px;border-radius:14px;}
  .ait-apiform{grid-template-columns:minmax(0,1fr);padding:10px;}
  .ait-apiprovider-actions{width:100%;justify-content:flex-end;}
}
`;

    function keyOf(selection) {
      return selection && selection.provider && selection.model
        ? selection.provider + '\u0000' + selection.model
        : '';
    }

    function parseKey(key) {
      if (typeof key !== 'string') return null;
      const split = key.indexOf('\u0000');
      if (split <= 0 || split === key.length - 1) return null;
      return { provider: key.slice(0, split), model: key.slice(split + 1) };
    }

    function readSavedModel() {
      try {
        const raw = window.localStorage.getItem(MODEL_STORAGE_KEY);
        if (!raw) return '';
        const parsed = JSON.parse(raw);
        return keyOf(parsed);
      } catch {
        return '';
      }
    }

    function writeSavedModel(key) {
      try {
        if (!key) {
          window.localStorage.removeItem(MODEL_STORAGE_KEY);
          return;
        }
        const selection = parseKey(key);
        if (!selection) return;
        window.localStorage.setItem(MODEL_STORAGE_KEY, JSON.stringify(selection));
      } catch { /* storage can be disabled in private modes */ }
    }

    function apiUrl(path) {
      return new URL(path, document.baseURI).toString();
    }

    async function readJson(response) {
      try {
        return await response.json();
      } catch {
        return null;
      }
    }

    function statusText(t, status) {
      if (status === 401) return t('status401');
      if (status === 403) return t('status403');
      if (status === 503) return t('status503');
      if (status === 400) return t('status400');
      if (status === 404) return t('status404');
      if (status === 429) return t('status429');
      return t('statusGeneric', { status });
    }

    function apiErrorText(t, response, data) {
      if (response.status === 401 || response.status === 403) return statusText(t, response.status);
      if (data && typeof data.error === 'string' && data.error) return data.error;
      return statusText(t, response.status);
    }

    function actionErrorMessage(t, err) {
      if (err instanceof TypeError) return t('networkError', { error: err.message || String(err) });
      return err instanceof Error ? err.message : String(err);
    }

    function ProviderPanel({ t, onChanged, onClose }) {
      const [providers, setProviders] = useState([]);
      const [presets, setPresets] = useState([]);
      const [loading, setLoading] = useState(true);
      const [error, setError] = useState('');
      const [notice, setNotice] = useState('');
      const [form, setForm] = useState(null);
      const [formError, setFormError] = useState('');
      const [discoverMessage, setDiscoverMessage] = useState('');
      const [discovering, setDiscovering] = useState(false);
      const [saving, setSaving] = useState(false);
      const [deletingId, setDeletingId] = useState('');
      const aliveRef = useRef(true);
      const formRef = useRef(null);
      formRef.current = form;
      const busyRef = useRef(false);

      const loadProviders = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
          const response = await fetch(apiUrl(PROVIDERS_ROUTE), {
            method: 'GET',
            headers: { accept: 'application/json' },
            credentials: 'same-origin',
          });
          const data = await readJson(response);
          if (!response.ok || !data || !data.ok) throw new Error(apiErrorText(t, response, data));
          if (!aliveRef.current) return;
          setProviders(Array.isArray(data.providers) ? data.providers : []);
          setPresets(Array.isArray(data.presets) ? data.presets : []);
        } catch (err) {
          if (aliveRef.current) {
            setError(t('apiLoadError', { error: actionErrorMessage(t, err) }));
          }
        } finally {
          if (aliveRef.current) setLoading(false);
        }
      }, [t]);

      useEffect(() => {
        aliveRef.current = true;
        loadProviders();
        return () => {
          aliveRef.current = false;
        };
      }, [loadProviders]);

      const startAdd = () => {
        const preset = presets.find((item) => item.id === 'openai') || presets[0]
          || { id: 'custom', name: '', protocol: 'openai', baseUrl: '', keyRequired: false };
        setForm({
          mode: 'add', id: '', preset: preset.id, name: preset.name, protocol: preset.protocol,
          baseUrl: preset.baseUrl, apiKey: '', apiKeySet: false, apiKeyHint: '', clearApiKey: false,
          modelOptions: [], selectedModel: '', manualMode: preset.id === 'custom', customModel: '',
          showAdvanced: preset.id === 'custom',
        });
        setFormError('');
        setDiscoverMessage('');
        setNotice('');
      };

      const startEdit = (provider) => {
        const preset = presets.find((item) => item.id === (provider.preset || '')) || null;
        const simple = Boolean(preset && preset.id !== 'custom' && preset.name === provider.name
          && preset.protocol === provider.protocol && preset.baseUrl === provider.baseUrl);
        setForm({
          mode: 'edit', id: provider.id, preset: provider.preset || 'custom', name: provider.name,
          protocol: provider.protocol, baseUrl: provider.baseUrl, apiKey: '',
          apiKeySet: Boolean(provider.apiKeySet), apiKeyHint: provider.apiKeyHint || '', clearApiKey: false,
          modelOptions: Array.isArray(provider.models) ? [...provider.models] : [],
          selectedModel: (provider.models || [])[0] || '', manualMode: false, customModel: '',
          showAdvanced: !simple,
        });
        setFormError('');
        setDiscoverMessage('');
        setNotice('');
      };

      const setField = (patch) => {
        setForm((prev) => (prev ? { ...prev, ...patch } : prev));
        setFormError('');
      };

      const onPresetChange = (event) => {
        const preset = presets.find((item) => item.id === event.target.value);
        if (!preset) return;
        setForm((prev) => {
          if (!prev) return prev;
          const previousNameWasPreset = presets.some((item) => item.name === prev.name);
          return {
            ...prev,
            preset: preset.id,
            name: preset.id === 'custom' ? (previousNameWasPreset ? '' : prev.name) : preset.name,
            protocol: preset.protocol,
            baseUrl: preset.baseUrl,
            modelOptions: [], selectedModel: '', manualMode: preset.id === 'custom', customModel: '',
            showAdvanced: preset.id === 'custom',
          };
        });
        setFormError('');
        setDiscoverMessage('');
      };

      const discover = async (override) => {
        const current = { ...(formRef.current || {}), ...(override || {}) };
        if (!formRef.current || busyRef.current) return;
        if (!current.name.trim() || !current.baseUrl.trim()) {
          setFormError(t('apiRequiredBasic'));
          return;
        }
        const preset = presets.find((item) => item.id === current.preset);
        const hasSavedKey = current.mode === 'edit' && current.apiKeySet;
        if (!current.apiKey.trim() && !hasSavedKey && (!preset || preset.keyRequired)) {
          setFormError(t('apiKeyFirst'));
          return;
        }
        setDiscovering(true);
        busyRef.current = true;
        setFormError('');
        setDiscoverMessage('');
        try {
          const response = await fetch(apiUrl(PROVIDERS_DISCOVER_ROUTE), {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({
              ...(current.mode === 'edit' ? { id: current.id } : {}),
              name: current.name.trim(), protocol: current.protocol, baseUrl: current.baseUrl.trim(),
              preset: current.preset, apiKey: current.apiKey.trim(), models: [],
            }),
          });
          const data = await readJson(response);
          if (!response.ok || !data || !data.ok) throw new Error(apiErrorText(t, response, data));
          const models = Array.isArray(data.models) ? data.models.filter((item) => typeof item === 'string') : [];
          if (!aliveRef.current) return;
          setForm((prev) => {
            if (!prev) return prev;
            let selectedModel = prev.selectedModel;
            let manualMode = prev.manualMode;
            if (models.length) {
              if (!models.includes(selectedModel)) selectedModel = models[0];
              manualMode = false;
            }
            return { ...prev, ...(override || {}), modelOptions: models, selectedModel, manualMode };
          });
          if (models.length) setDiscoverMessage(t('apiDiscoverOk', { count: models.length }));
          else setFormError(t('apiNoModels'));
        } catch (err) {
          if (aliveRef.current) setFormError(actionErrorMessage(t, err));
        } finally {
          busyRef.current = false;
          if (aliveRef.current) setDiscovering(false);
        }
      };

      const save = async () => {
        if (!form || busyRef.current) return;
        const chosen = (form.manualMode ? form.customModel : form.selectedModel).trim();
        if (!form.name.trim() || !form.baseUrl.trim()) {
          setFormError(t('apiRequiredBasic'));
          return;
        }
        if (!chosen) {
          setFormError(t('apiModelRequired'));
          return;
        }
        const models = [];
        for (const item of [...form.modelOptions, chosen]) {
          if (typeof item === 'string' && item.trim() && !models.includes(item.trim())) models.push(item.trim());
        }
        setSaving(true);
        busyRef.current = true;
        setFormError('');
        try {
          const response = await fetch(apiUrl(PROVIDERS_ROUTE), {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({
              ...(form.mode === 'edit' ? { id: form.id } : {}),
              name: form.name.trim(), protocol: form.protocol, baseUrl: form.baseUrl.trim(),
              preset: form.preset, models,
              ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}),
              clearApiKey: Boolean(form.clearApiKey && !form.apiKey.trim() && form.apiKeySet),
            }),
          });
          const data = await readJson(response);
          if (!response.ok || !data || !data.ok) throw new Error(apiErrorText(t, response, data));
          const saved = data.provider || null;
          const name = (saved && saved.name) || form.name.trim();
          const selection = saved && saved.id ? keyOf({ provider: 'external:' + saved.id, model: chosen }) : '';
          if (!aliveRef.current) return;
          setForm(null);
          setNotice(t('apiSaved', { name }));
          await loadProviders();
          if (typeof onChanged === 'function') onChanged(selection);
        } catch (err) {
          if (aliveRef.current) setFormError(actionErrorMessage(t, err));
        } finally {
          busyRef.current = false;
          if (aliveRef.current) setSaving(false);
        }
      };

      const remove = async (provider) => {
        if (deletingId || busyRef.current) return;
        if (typeof window.confirm === 'function' && !window.confirm(t('apiDeleteConfirm', { name: provider.name }))) {
          return;
        }
        setDeletingId(provider.id);
        busyRef.current = true;
        setError('');
        setNotice('');
        try {
          const response = await fetch(apiUrl(PROVIDERS_DELETE_ROUTE), {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ id: provider.id }),
          });
          const data = await readJson(response);
          if (!response.ok || !data || !data.ok) throw new Error(apiErrorText(t, response, data));
          if (!aliveRef.current) return;
          setForm((prev) => (prev && prev.id === provider.id ? null : prev));
          setNotice(t('apiDeleted', { name: provider.name }));
          await loadProviders();
          if (typeof onChanged === 'function') onChanged();
        } catch (err) {
          if (aliveRef.current) setError(actionErrorMessage(t, err));
        } finally {
          busyRef.current = false;
          if (aliveRef.current) setDeletingId('');
        }
      };

      const currentPreset = form ? (presets.find((item) => item.id === form.preset) || null) : null;
      return h('section', { className: 'ait-apipanel', id: 'ait-api-panel', 'aria-label': t('apiSettingsTitle') },
        h('div', { className: 'ait-apipanel-head' },
          h('div', null,
            h('h2', { className: 'ait-apipanel-title' }, t('apiSettingsTitle')),
            h('p', { className: 'ait-apipanel-desc' }, t('apiSettingsDesc'))),
          h('button', { type: 'button', className: 'ait-btn', onClick: onClose }, t('apiClose'))),
        h('div', { className: 'ait-apidefault' },
          h('div', { className: 'ait-apidefault-title' }, t('apiDefaultTitle')),
          h('div', { className: 'ait-apidefault-desc' }, t('apiDefaultDesc'))),
        loading ? h('p', { className: 'ait-apimessage' }, t('apiLoading')) : null,
        error ? h('p', { className: 'ait-apimessage is-error', role: 'alert' }, error) : null,
        notice ? h('p', { className: 'ait-apimessage is-ok', role: 'status' }, notice) : null,
        !loading
          ? h('div', { className: 'ait-apilist' },
            providers.length
              ? providers.map((provider) => h('div', {
                key: provider.id, className: 'ait-apiprovider', 'data-provider-id': provider.id,
              },
              h('div', { className: 'ait-apiprovider-info' },
                h('div', { className: 'ait-apiprovider-name' }, provider.name),
                h('div', { className: 'ait-apiprovider-meta' },
                  (t('apiProtocolShort_' + provider.protocol) || provider.protocol) + ' · ' + provider.baseUrl),
                h('div', { className: 'ait-apiprovider-badges' },
                  h('span', { className: 'ait-badge' }, t('apiModelsCount', { count: (provider.models || []).length })),
                  h('span', { className: 'ait-badge' + (provider.apiKeySet ? ' is-key' : '') },
                    provider.apiKeySet ? t('apiKeyBadge', { hint: provider.apiKeyHint }) : t('apiKeyNone')))),
              h('div', { className: 'ait-apiprovider-actions' },
                h('button', {
                  type: 'button', className: 'ait-btn', onClick: () => startEdit(provider),
                  disabled: saving || discovering || Boolean(deletingId),
                }, t('apiEdit')),
                h('button', {
                  type: 'button', className: 'ait-btn is-danger', onClick: () => remove(provider),
                  disabled: Boolean(deletingId) || saving || discovering,
                }, deletingId === provider.id ? t('apiSaving') : t('apiDelete')))))
              : h('div', { className: 'ait-emptyline' }, t('apiEmpty')))
          : null,
        !loading && !form
          ? h('div', { className: 'ait-apiactions' },
            h('button', {
              id: 'ait-api-add', type: 'button', className: 'ait-btn is-primary', onClick: startAdd,
            }, '+ ' + t('apiAdd')))
          : null,
        form
          ? h('form', {
            className: 'ait-apiform',
            onSubmit: (event) => {
              event.preventDefault();
              save();
            },
          },
          h('h3', { className: 'ait-apiform-title' }, t(form.mode === 'edit' ? 'apiFormEdit' : 'apiFormAdd')),
          h('div', { className: 'ait-field ait-span2' },
            h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-api-preset' }, t('apiPreset')),
            h('select', {
              id: 'ait-api-preset', className: 'ait-select', value: form.preset, onChange: onPresetChange,
            }, presets.map((preset) => h('option', { key: preset.id, value: preset.id }, preset.name))),
            h('div', { className: 'ait-apifieldhint' }, t('apiPresetHint'))),
          currentPreset && currentPreset.keyRequired
            ? h('div', { className: 'ait-apifieldhint ait-span2 ait-apikeyhelp' },
              currentPreset.keyUrl
                ? h('a', {
                  id: 'ait-api-keylink', className: 'ait-link', href: currentPreset.keyUrl,
                  target: '_blank', rel: 'noopener noreferrer',
                }, t('apiKeyGet', { provider: currentPreset.name }))
                : null,
              h('span', null, t('apiKeySteps')))
            : h('div', { className: 'ait-apifieldhint ait-span2' },
              t(currentPreset && currentPreset.id === 'custom' ? 'apiKeyOptional' : 'apiKeyLocal')),
          h('div', { className: 'ait-field ait-span2' },
            h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-api-key' }, t('apiKeyLabel')),
            h('input', {
              id: 'ait-api-key', className: 'ait-input', type: 'password', autoComplete: 'off', maxLength: 4096,
              value: form.apiKey,
              placeholder: t(form.mode === 'edit' && form.apiKeySet ? 'apiKeyPlaceholderEdit' : 'apiKeyPlaceholder'),
              onChange: (event) => setField({ apiKey: event.target.value }),
              onBlur: (event) => {
                const apiKey = event.target.value;
                if (apiKey.trim() && !form.modelOptions.length && !discovering && !saving) {
                  discover({ apiKey });
                }
              },
            }),
            form.mode === 'edit' && form.apiKeySet
              ? h('div', { className: 'ait-apifieldhint' },
                t('apiKeySavedHint', { hint: form.apiKeyHint }) + ' ',
                h('label', { className: 'ait-checkbox' },
                  h('input', {
                    id: 'ait-api-clear-key', type: 'checkbox', checked: Boolean(form.clearApiKey),
                    onChange: (event) => setField({ clearApiKey: event.target.checked }),
                  }),
                  t('apiClearKey')))
              : null),
          h('div', { className: 'ait-field ait-span2' },
            h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-api-model' }, t('apiModelLabel')),
            h('div', { className: 'ait-apimodelrow' },
              h('select', {
                id: 'ait-api-model', className: 'ait-select',
                value: form.manualMode ? '__manual__' : (form.selectedModel || ''),
                onChange: (event) => {
                  const value = event.target.value;
                  if (value === '__manual__') setField({ manualMode: true, selectedModel: '' });
                  else setField({ manualMode: false, selectedModel: value });
                },
              },
              h('option', { value: '' }, form.modelOptions.length ? t('apiModelPick') : t('apiModelPlaceholder')),
              form.modelOptions.map((model) => h('option', { key: model, value: model }, model)),
              h('option', { value: '__manual__' }, t('apiModelCustom'))),
              h('button', {
                id: 'ait-api-discover', type: 'button', className: 'ait-btn', onClick: () => discover(),
                disabled: discovering || saving,
              }, discovering ? t('apiDiscovering') : t('apiDiscover'))),
            form.manualMode
              ? h('input', {
                id: 'ait-api-model-custom', className: 'ait-input', type: 'text', maxLength: 200, spellCheck: false,
                value: form.customModel, placeholder: t('apiModelCustomPlaceholder'),
                'aria-label': t('apiModelCustomLabel'),
                onChange: (event) => setField({ customModel: event.target.value }),
              })
              : null,
            h('div', { className: 'ait-apifieldhint' }, t('apiModelHint')),
            discoverMessage ? h('p', { className: 'ait-apimessage is-ok', role: 'status' }, discoverMessage) : null),
          h('div', { className: 'ait-span2 ait-apiactions' },
            h('button', {
              id: 'ait-api-advanced', type: 'button', className: 'ait-btn',
              'aria-expanded': Boolean(form.showAdvanced),
              onClick: () => setField({ showAdvanced: !form.showAdvanced }),
            }, (form.showAdvanced ? '▾ ' : '▸ ') + t('apiAdvanced'))),
          form.showAdvanced
            ? h('div', { className: 'ait-field' },
              h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-api-name' }, t('apiName')),
              h('input', {
                id: 'ait-api-name', className: 'ait-input', type: 'text', maxLength: 60,
                value: form.name, placeholder: t('apiNamePlaceholder'),
                onChange: (event) => setField({ name: event.target.value }),
              }))
            : null,
          form.showAdvanced
            ? h('div', { className: 'ait-field' },
              h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-api-protocol' }, t('apiProtocol')),
              h('select', {
                id: 'ait-api-protocol', className: 'ait-select', value: form.protocol,
                onChange: (event) => setField({ protocol: event.target.value }),
              }, ['openai', 'anthropic', 'gemini'].map((protocol) =>
                h('option', { key: protocol, value: protocol }, t('apiProtocol_' + protocol)))))
            : null,
          form.showAdvanced
            ? h('div', { className: 'ait-field ait-span2' },
              h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-api-baseurl' }, t('apiBaseUrl')),
              h('input', {
                id: 'ait-api-baseurl', className: 'ait-input', type: 'text', maxLength: 2048, spellCheck: false,
                value: form.baseUrl, placeholder: t('apiBaseUrlPlaceholder'),
                onChange: (event) => setField({ baseUrl: event.target.value }),
              }))
            : null,
          h('div', { className: 'ait-apifieldhint ait-span2' }, t('apiKeyNotice')),
          formError ? h('p', { className: 'ait-apimessage is-error ait-span2', role: 'alert' }, formError) : null,
          h('div', { className: 'ait-apiformfoot' },
            h('button', {
              type: 'button', className: 'ait-btn', disabled: saving,
              onClick: () => {
                setForm(null);
                setFormError('');
                setDiscoverMessage('');
              },
            }, t('apiCancel')),
            h('button', {
              id: 'ait-api-save', type: 'submit', className: 'ait-btn is-primary', disabled: saving || discovering,
            }, saving ? t('apiSaving') : t('apiSave'))))
          : null,
        h('details', { className: 'ait-apihelp', id: 'ait-api-custom-help' },
          h('summary', null, t('apiCustomTitle')),
          h('ol', null,
            [1, 2, 3, 4, 5].map((step) => h('li', { key: step }, t('apiCustomStep' + step)))),
          h('div', { className: 'ait-apihelp-example' },
            h('strong', null, t('apiCustomExampleTitle') + '：'), t('apiCustomExample'))));
    }

    async function copyText(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text);
          return true;
        } catch { /* fall through to the selection path */ }
      }
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.left = '-9999px';
        area.style.top = '0';
        document.body.appendChild(area);
        area.focus();
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        return ok;
      } catch {
        return false;
      }
    }

    function TranslatorIcon({ size = 17 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M3.5 5h7.2M7.1 3v2M4.8 5c.4 3.1 2.5 5.7 5.8 7.2M10.2 5c-.5 4.1-3 7.2-6.8 8.8' }),
      h('path', { d: 'M12.6 20l4.2-9.5L21 20M14 17.1h5.6' }));
    }

    function RefreshIcon() {
      return h('svg', {
        width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M20 11a8 8 0 1 0-2.3 6.3' }),
      h('path', { d: 'M20 4v7h-7' }));
    }

    function SwapIcon() {
      return h('svg', {
        width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M7 7h12l-3-3M17 17H5l3 3' }));
    }

    function TranslateIcon() {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round',
        strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M4 5h7M7.5 3v2M5 5c.5 3.3 2.6 6 6 7.4M10 5c-.5 4-3 7-7 8.7' }),
      h('path', { d: 'M13 20l4-9 4 9M14.5 17h5' }));
    }

    function CopyIcon({ copied }) {
      return copied
        ? h('svg', {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
          stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round',
          strokeLinejoin: 'round', 'aria-hidden': true,
        }, h('path', { d: 'M5 12.5l4.3 4.3L19 7' }))
        : h('svg', {
          width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none',
          stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round',
          strokeLinejoin: 'round', 'aria-hidden': true,
        },
        h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }),
        h('path', { d: 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1' }));
    }

    class PanelBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(error) {
        return { error };
      }
      render() {
        if (this.state.error) {
          const t = this.props.t || ((key) => key);
          const message = this.state.error instanceof Error ? this.state.error.message : String(this.state.error);
          return h('div', { className: 'ait-root notranslate', translate: 'no' },
            h('div', { className: 'ait-shell' },
              h('div', { className: 'ait-error', role: 'alert' },
                h('div', { className: 'ait-error-body' },
                  h('div', { className: 'ait-error-title' }, t('panelErrorTitle')),
                  String(message || ''),
                  h('div', { className: 'ait-error-hint' }, t('panelErrorHint')),
                  h('button', { type: 'button', className: 'ait-primary', onClick: () => this.setState({ error: null }) }, t('panelErrorReload'))))));
        }
        return this.props.children;
      }
    }

    function UiLanguageSwitch({ locale, t }) {
      const [snapshot, setSnapshot] = useState(() => locale.getSnapshot());
      useEffect(() => {
        let alive = true;
        const sync = () => {
          if (alive) setSnapshot(locale.getSnapshot());
        };
        sync();
        const unsubscribe = locale.subscribe(sync);
        return () => {
          alive = false;
          if (typeof unsubscribe === 'function') unsubscribe();
        };
      }, [locale]);
      const current = snapshot && typeof snapshot.active === 'string' ? snapshot.active.toLowerCase() : '';
      const effective = current === 'zh' || current.indexOf('zh-') === 0 ? 'zh' : 'en';
      const options = [
        { id: 'zh', label: 'CH', titleKey: 'langZhTitle' },
        { id: 'en', label: 'EN', titleKey: 'langEnTitle' },
      ];
      const choose = (id) => {
        try {
          locale.setLocale(id);
        } catch (err) {
          console.warn('dsh-translation-suite: switching interface language failed', err);
        }
      };
      return h('div', { className: 'ait-langswitch', role: 'group', 'aria-label': t('uiLanguage') },
        options.map((option, index) => h(React.Fragment, { key: option.id },
          index ? h('span', { className: 'ait-langsep', 'aria-hidden': 'true' }, '/') : null,
          h('button', {
            type: 'button',
            className: 'ait-langbtn',
            'aria-pressed': effective === option.id,
            'aria-label': t(option.titleKey),
            title: t(option.titleKey),
            onClick: () => choose(option.id),
          }, option.label))));
    }

    function App({ t, locale }) {
      const [form, setForm] = useState(() => ({ ...draft, mode: MODES.includes(draft.mode) ? draft.mode : 'general' }));
      const formRef = useRef(form);
      formRef.current = form;
      const [catalog, setCatalog] = useState(null);
      const [modelsLoading, setModelsLoading] = useState(false);
      const [modelsError, setModelsError] = useState('');
      const [showProviders, setShowProviders] = useState(false);
      const [loading, setLoading] = useState(false);
      const [error, setError] = useState('');
      const [copied, setCopied] = useState(false);
      const [copyError, setCopyError] = useState('');
      const aliveRef = useRef(true);

      const update = useCallback((patch) => {
        setForm((prev) => {
          const next = { ...prev, ...patch };
          Object.assign(draft, next);
          return next;
        });
      }, []);

      const loadModels = useCallback(async (selection) => {
        setModelsLoading(true);
        setModelsError('');
        try {
          const response = await fetch(apiUrl(MODELS_ROUTE), {
            method: 'GET',
            headers: { accept: 'application/json' },
            credentials: 'same-origin',
          });
          const data = await readJson(response);
          if (!response.ok || !data || !data.ok) {
            const message = response.status === 401 || response.status === 403 || response.status === 503
              ? statusText(t, response.status)
              : ((data && data.error) || statusText(t, response.status));
            throw new Error(message);
          }
          const providers = Array.isArray(data.providers) ? data.providers : [];
          const nextCatalog = {
            current: data.current && data.current.provider && data.current.model ? data.current : null,
            providers,
          };
          if (!aliveRef.current) return;
          setCatalog(nextCatalog);
          const keys = new Set();
          for (const provider of providers) {
            for (const model of provider.models || []) {
              keys.add(keyOf({ provider: provider.id, model: model.id }));
            }
          }
          let key = '';
          if (typeof selection === 'string' && selection && keys.has(selection)) {
            key = selection;
          } else {
            key = formRef.current.modelKey;
            if (key && !keys.has(key)) {
              key = '';
              writeSavedModel('');
            }
            if (!key && !nextCatalog.current) {
              for (const provider of providers) {
                const first = (provider.models || [])[0];
                if (first) {
                  key = keyOf({ provider: provider.id, model: first.id });
                  break;
                }
              }
            }
          }
          if (key !== formRef.current.modelKey) update({ modelKey: key });
          if (key) writeSavedModel(key);
        } catch (err) {
          if (aliveRef.current) {
            setModelsError(err instanceof Error ? err.message : String(err));
          }
        } finally {
          if (aliveRef.current) setModelsLoading(false);
        }
      }, [t, update]);

      useEffect(() => {
        aliveRef.current = true;
        const saved = readSavedModel();
        if (saved && !formRef.current.modelKey) update({ modelKey: saved });
        loadModels();
        return () => {
          aliveRef.current = false;
        };
      }, [loadModels, update]);

      const selected = parseKey(form.modelKey);
      const defaultName = catalog && catalog.current
        ? (catalog.current.name || catalog.current.model)
        : '';
      const defaultLabel = defaultName
        ? t('modelDefaultNamed', { name: defaultName })
        : (catalog ? t('modelDefaultEmpty') : t('modelDefault'));
      const currentModels = new Set();
      if (catalog) {
        for (const provider of catalog.providers) {
          for (const model of provider.models || []) {
            currentModels.add(keyOf({ provider: provider.id, model: model.id }));
          }
        }
      }
      const hasSavedUnknown = Boolean(form.modelKey) && !currentModels.has(form.modelKey);
      const parsedSaved = parseKey(form.modelKey);

      const chooseMode = (mode) => {
        update({ mode });
        setError('');
      };

      const disableSwap = form.sourceLang === 'auto' || form.targetLang === 'other';
      const swap = () => {
        if (disableSwap) return;
        update({ sourceLang: form.targetLang, targetLang: form.sourceLang });
      };

      const onTextChange = (event) => {
        update({ text: event.target.value });
        if (error) setError('');
      };

      const clearAll = () => {
        update({ text: '', output: '', outputModel: '', warnings: [] });
        setError('');
        setCopied(false);
        setCopyError('');
      };

      const translate = async () => {
        if (loading) return;
        const text = form.text;
        if (!text.trim()) {
          setError(t('errEmpty'));
          return;
        }
        if (text.length > MAX_TEXT) {
          setError(t('errTooLong', { max: MAX_TEXT }));
          return;
        }
        if (form.targetLang === 'other' && !form.targetOther.trim()) {
          setError(t('errCustomTarget'));
          return;
        }
        setLoading(true);
        setError('');
        setCopyError('');
        setCopied(false);
        update({ output: '', outputModel: '', warnings: [] });
        const payload = {
          text,
          sourceLang: form.sourceLang,
          targetLang: form.targetLang,
          targetOther: form.targetLang === 'other' ? form.targetOther : '',
          mode: form.mode,
          domain: form.domain,
          domainHint: form.domainHint,
          glossary: form.glossary,
          styleNotes: form.styleNotes,
          mediaType: form.mediaType,
          scene: form.scene,
          relationship: form.relationship,
        };
        const chosen = selected || parseKey(form.modelKey);
        if (chosen) {
          payload.provider = chosen.provider;
          payload.model = chosen.model;
        }
        try {
          const response = await fetch(apiUrl(TRANSLATE_ROUTE), {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify(payload),
          });
          const data = await readJson(response);
          if (!response.ok || !data || !data.ok) {
            const message = response.status === 401 || response.status === 403 || response.status === 503
              ? statusText(t, response.status)
              : ((data && data.error) || statusText(t, response.status));
            throw new Error(message);
          }
          const result = {
            output: typeof data.translation === 'string' ? data.translation : '',
            outputModel: (data.model && (data.model.name || data.model.model)) || '',
            warnings: Array.isArray(data.warnings) ? data.warnings.filter((item) => typeof item === 'string') : [],
          };
          Object.assign(draft, result);
          if (aliveRef.current) update(result);
        } catch (err) {
          if (!aliveRef.current) return;
          if (err instanceof TypeError) {
            setError(t('networkError', { error: err.message || String(err) }));
          } else {
            setError(err instanceof Error ? err.message : String(err));
          }
          Object.assign(draft, { output: '', outputModel: '', warnings: [] });
        } finally {
          if (aliveRef.current) setLoading(false);
        }
      };

      const onKeyDown = (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.preventDefault();
          translate();
        }
      };

      const copyOutput = async () => {
        if (!form.output) return;
        const ok = await copyText(form.output);
        if (ok) {
          setCopied(true);
          setCopyError('');
          window.setTimeout(() => {
            if (aliveRef.current) setCopied(false);
          }, 1600);
        } else {
          setCopyError(t('copyFailed'));
        }
      };

      const countOver = form.text.length > MAX_TEXT;
      const modeDesc = t('modeDesc_' + form.mode);
      const defaultHint = modelsError
        ? t('modelError', { error: modelsError })
        : (modelsLoading ? t('modelLoading') : t('modelHint'));

      return h('div', { className: 'ait-root' },
        h('div', { className: 'ait-shell' },
          h('header', { className: 'ait-topbar' },
            h('div', { className: 'ait-brand' },
              h('div', { className: 'ait-logo' }, h(TranslatorIcon, { size: 25 })),
              h('div', null,
                h('h1', { className: 'ait-title' }, t('title')),
                h('p', { className: 'ait-subtitle' }, t('subtitle')))),
            h('div', { className: 'ait-topright' },
              h('div', { className: 'ait-modelbox' },
              h('div', { className: 'ait-modelrow' },
                h('label', { className: 'ait-modellabel', htmlFor: 'ait-model-select' }, t('modelLabel')),
                h('select', {
                  id: 'ait-model-select',
                  className: 'ait-select ait-modelsel',
                  value: form.modelKey,
                  'aria-label': t('modelLabel'),
                  onChange: (event) => {
                    const key = event.target.value;
                    update({ modelKey: key });
                    writeSavedModel(key);
                  },
                },
                h('option', { value: '' }, defaultLabel),
                hasSavedUnknown && parsedSaved
                  ? h('option', { value: form.modelKey }, t('modelSaved'))
                  : null,
                catalog && catalog.providers.map((provider) => h('optgroup', {
                  key: provider.id,
                  label: provider.source === 'external' ? t('externalGroup', { name: provider.name }) : provider.name,
                },
                  (provider.models || []).map((model) => {
                    const key = keyOf({ provider: provider.id, model: model.id });
                    return h('option', { key, value: key }, model.name || model.id);
                  })))),
                h('button', {
                  type: 'button',
                  className: 'ait-iconbtn',
                  title: t('modelRefresh'),
                  'aria-label': t('modelRefresh'),
                  onClick: () => loadModels(),
                  disabled: modelsLoading,
                }, modelsLoading ? h('span', { className: 'ait-spinner', style: { borderTopColor: 'var(--dsw-alias-label-secondary, #5b6470)', borderColor: 'var(--dsw-alias-border-l2, #e0e4ea)', borderTopStyle: 'solid' } }) : h(RefreshIcon))),
              h('div', { className: 'ait-modelfoot' },
                h('div', { className: 'ait-modelhint' + (modelsError ? ' is-error' : ''), role: modelsError ? 'alert' : undefined }, defaultHint),
                h('button', {
                  type: 'button',
                  id: 'ait-api-toggle',
                  className: 'ait-apilink',
                  'aria-expanded': showProviders,
                  'aria-controls': 'ait-api-panel',
                  onClick: () => setShowProviders((value) => !value),
                }, t('apiSettings')))),
              h(UiLanguageSwitch, { locale, t }))),

          showProviders
            ? h(ProviderPanel, { t, onChanged: loadModels, onClose: () => setShowProviders(false) })
            : null,

          h('section', { className: 'ait-controls', 'aria-label': t('title') },
            h('div', { className: 'ait-langrow' },
              h('div', { className: 'ait-field' },
                h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-source-lang' }, t('sourceLabel')),
                h('select', {
                  id: 'ait-source-lang', className: 'ait-select', value: form.sourceLang,
                  onChange: (event) => update({ sourceLang: event.target.value }),
                },
                h('option', { value: 'auto' }, t('autoDetect')),
                LANGUAGES.map((language) => h('option', { key: language.id, value: language.id }, language.label)))),
              h('button', {
                type: 'button', className: 'ait-swap', onClick: swap, disabled: disableSwap,
                title: disableSwap ? t('swapUnavailable') : t('swap'), 'aria-label': t('swap'),
              }, h(SwapIcon)),
              h('div', { className: 'ait-field' },
                h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-target-lang' }, t('targetLabel')),
                h('select', {
                  id: 'ait-target-lang', className: 'ait-select', value: form.targetLang,
                  onChange: (event) => update({ targetLang: event.target.value }),
                },
                LANGUAGES.map((language) => h('option', { key: language.id, value: language.id }, language.label)),
                h('option', { value: 'other' }, t('otherLanguage'))))),
            h('div', { className: 'ait-modes', role: 'group', 'aria-label': t('modeLabel') },
              h('span', { className: 'ait-modelabel' }, t('modeLabel')),
              MODES.map((mode) => h('button', {
                key: mode, type: 'button', className: 'ait-chip', 'aria-pressed': form.mode === mode,
                onClick: () => chooseMode(mode),
              }, t('mode_' + mode)))),
            h('p', { className: 'ait-modedesc' }, modeDesc),
            h('div', { className: 'ait-options' },
                form.mode === 'domain'
                  ? h('div', { className: 'ait-field' },
                    h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-domain' }, t('domainLabel')),
                    h('select', {
                      id: 'ait-domain', className: 'ait-select', value: form.domain,
                      onChange: (event) => update({ domain: event.target.value }),
                    }, DOMAINS.map((domain) => h('option', { key: domain, value: domain }, t('domain_' + domain)))))
                  : null,
                form.mode === 'general'
                  ? h('div', { className: 'ait-field' },
                    h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-domain-hint' }, t('domainHintLabel')),
                    h('input', {
                      id: 'ait-domain-hint', className: 'ait-input', type: 'text', maxLength: 40,
                      value: form.domainHint, placeholder: t('domainHintPlaceholder'),
                      onChange: (event) => update({ domainHint: event.target.value }),
                    }))
                  : null,
                form.mode === 'news'
                  ? h('div', { className: 'ait-field' },
                    h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-media-type' }, t('mediaTypeLabel')),
                    h('input', {
                      id: 'ait-media-type', className: 'ait-input', type: 'text', maxLength: 40,
                      value: form.mediaType, placeholder: t('mediaTypePlaceholder'),
                      onChange: (event) => update({ mediaType: event.target.value }),
                    }))
                  : null,
                form.mode === 'dialect'
                  ? [
                    h('div', { key: 'scene', className: 'ait-field' },
                      h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-scene' }, t('sceneLabel')),
                      h('input', {
                        id: 'ait-scene', className: 'ait-input', type: 'text', maxLength: 60,
                        value: form.scene, placeholder: t('scenePlaceholder'),
                        onChange: (event) => update({ scene: event.target.value }),
                      })),
                    h('div', { key: 'relationship', className: 'ait-field' },
                      h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-relationship' }, t('relationshipLabel')),
                      h('input', {
                        id: 'ait-relationship', className: 'ait-input', type: 'text', maxLength: 60,
                        value: form.relationship, placeholder: t('relationshipPlaceholder'),
                        onChange: (event) => update({ relationship: event.target.value }),
                      })),
                  ]
                  : null,
                form.mode === 'general' || form.mode === 'news' || form.mode === 'dialect'
                  ? h('div', { className: 'ait-field' },
                    h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-style-notes' }, t('styleNotesLabel')),
                    h('input', {
                      id: 'ait-style-notes', className: 'ait-input', type: 'text', maxLength: 300,
                      value: form.styleNotes, placeholder: t('styleNotesPlaceholder'),
                      onChange: (event) => update({ styleNotes: event.target.value }),
                    }))
                  : null,
                form.mode === 'general' || form.mode === 'news'
                  ? h('div', { className: 'ait-field is-full' },
                    h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-glossary' }, t('glossaryLabel')),
                    h('textarea', {
                      id: 'ait-glossary', className: 'ait-notes', rows: 2, maxLength: 2000,
                      value: form.glossary, placeholder: t('glossaryPlaceholder'),
                      onChange: (event) => update({ glossary: event.target.value }),
                    }))
                  : null,
                form.targetLang === 'other'
                  ? h('div', { className: 'ait-field is-wide' },
                    h('label', { className: 'ait-fieldlabel', htmlFor: 'ait-target-other' }, t('customTargetLabel')),
                    h('input', {
                      id: 'ait-target-other', className: 'ait-input', type: 'text', maxLength: 40,
                      value: form.targetOther, placeholder: t('customTargetPlaceholder'),
                      onChange: (event) => update({ targetOther: event.target.value }),
                    }))
                  : null)),

          error
            ? h('div', { className: 'ait-error', role: 'alert' },
              h('div', { className: 'ait-error-body' },
                h('div', { className: 'ait-error-title' }, t('errorTitle')),
                error))
            : null,

          h('div', { className: 'ait-workspace' },
            h('section', { className: 'ait-card', 'aria-label': t('inputLabel') },
              h('div', { className: 'ait-card-head' },
                h('div', { className: 'ait-card-title' }, h('span', { className: 'ait-dot' }), t('inputLabel'))),
              h('textarea', {
                className: 'ait-textarea', value: form.text, 'aria-label': t('inputLabel'),
                placeholder: t('inputPlaceholder'), spellCheck: false, onChange: onTextChange, onKeyDown,
              }),
              h('div', { className: 'ait-inputfoot' },
                h('span', { className: 'ait-count' + (countOver ? ' is-over' : '') },
                  t('charCount', { count: form.text.length, max: MAX_TEXT })),
                h('div', { className: 'ait-inputbuttons' },
                  form.text
                    ? h('button', { type: 'button', className: 'ait-textbtn', onClick: clearAll }, t('clear'))
                    : null,
                  h('button', {
                    type: 'button', className: 'ait-primary', onClick: translate, disabled: loading || countOver,
                  },
                  loading ? h('span', { className: 'ait-spinner' }) : h(TranslateIcon),
                  loading ? t('translating') : t('translate'))))),
            h('section', { className: 'ait-card', 'aria-label': t('outputLabel') },
              h('div', { className: 'ait-card-head' },
                h('div', { className: 'ait-card-title' }, h('span', { className: 'ait-dot' }), t('outputLabel')),
                h('div', { className: 'ait-card-actions' },
                  copyError ? h('span', { className: 'ait-count', role: 'alert' }, copyError) : null,
                  h('button', {
                    type: 'button', className: 'ait-textbtn' + (copied ? ' is-copied' : ''),
                    onClick: copyOutput, disabled: !form.output,
                  }, h(CopyIcon, { copied }), ' ', copied ? t('copied') : t('copy')))),
              form.warnings.length
                ? h('div', { className: 'ait-warnings', role: 'status' }, form.warnings.map((warning, index) => h('div', { key: index }, warning)))
                : null,
              form.output
                ? h('div', { className: 'ait-output' },
                  h('pre', { className: 'ait-output-text' + (loading ? ' is-loading' : '') }, form.output))
                : h('div', { className: 'ait-output' },
                  h('div', { className: 'ait-empty' },
                    h('div', { className: 'ait-empty-icon' }, h(TranslatorIcon, { size: 22 })),
                    h('div', { className: 'ait-empty-title' }, loading ? t('translating') : t('outputEmptyTitle')),
                    h('div', { className: 'ait-empty-hint' }, loading ? '' : t('outputEmptyHint')),
                    h('div', { className: 'ait-empty-hint' }, t('outputPlaceholderHint')))))),

          h('footer', { className: 'ait-footer' },
            h('span', { className: 'ait-footer-model' },
              form.outputModel ? t('resultModel', { model: form.outputModel }) : ''),
            h('span', null, t('disclaimer')))));
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'translation-suite: dictionaries');
      const t = ctx.locale.bind(NS);
      ctx.effect(() => {
        const style = document.createElement('style');
        style.id = 'dsh-translation-suite/ai-translator';
        style.textContent = STYLE;
        (document.head || document.documentElement).appendChild(style);
        return () => style.remove();
      }, 'translation-suite: ai-translator styles');

      const register = (slot, options, component) => {
        try {
          ctx.slots.inject(slot, () => ctx.slots.register({ name: slot, ...options }, component));
        } catch (err) {
          console.warn(`dsh-translation-suite: registering ${slot} failed`, err);
        }
      };
      register('main', { key: PANEL_ID, locale: NS }, () =>
        h('div', { className: 'ait-root notranslate', translate: 'no' }, h(PanelBoundary, { t }, h(App, { t, locale: ctx.locale }))));
      register('sidebar.panellist', { id: PANEL_ID, order: 3, label: () => t('nav'), locale: NS }, (owner = {}) =>
        h(TranslatorIcon, { size: owner.size || 17 }));
    }

    exports.inject = ['slots', 'locale'];
    exports.apply = apply;
    exports.name = 'dsh-translation-suite';
    return module.exports;
  },
});
