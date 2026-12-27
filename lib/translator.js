/**
 * AI Translator web routes for dsh-translation-suite.
 *
 * The browser panel only talks to these same-origin routes; the Host asks the
 * configured DSH model to translate through `ctx.llm.stream`, so the API key and
 * model routing stay on the Host and never reach the page (including a phone on
 * the same LAN).
 */

import {
  createProviderService,
  externalProfileId,
  isExternalProvider,
} from './providers.js'

export const MODELS_ROUTE = '/ai-translator/api/models'
export const TRANSLATE_ROUTE = '/ai-translator/api/translate'
export const PROVIDERS_ROUTE = '/ai-translator/api/providers'
export const PROVIDERS_DELETE_ROUTE = '/ai-translator/api/providers/delete'
export const PROVIDERS_DISCOVER_ROUTE = '/ai-translator/api/providers/discover'

const MAX_TEXT_CHARS = 20_000
const MAX_BODY_BYTES = 512 * 1024
const MAX_OUTPUT_TOKENS = 12_000
const TIMEOUT_MS = 180_000
const PROVIDER_NAME = 'dsh-translation-suite'

const LANG_NAMES = {
  zh: '简体中文',
  ja: '日语',
  en: '英语',
  ko: '韩语',
  fr: '法语',
  de: '德语',
  es: '西班牙语',
  ru: '俄语',
}

const MODES = ['general', 'news', 'dialect', 'domain']
const TEMPERATURE_BY_MODE = {
  general: 0.2,
  news: 0.3,
  dialect: 0.5,
  domain: 0.25,
}

const DOMAINS = {
  tech: {
    label: '科技',
    rule: '技术术语、编程语言语法、代码片段与原文完全一致；HTML 标签合理调整；产品名、公司名、技术缩写保留原始形式；软件界面元素沿用官方本地化译法。',
  },
  academic: {
    label: '学术',
    rule: '保留学术术语、专业词汇、学科行话；保留引文、参考文献、书目格式；保持正式学术语气与行文复杂度；精确翻译数学公式与科学符号。',
  },
  news: {
    label: '新闻媒体',
    rule: '保持新闻报道风格、语气和表达；保留专有名词、人名、机构名、地名；标题简洁有力；引文精准；新闻术语、电头、出处准确。',
  },
  music: {
    label: '音乐',
    rule: '艺术家、乐队、唱片公司名称保留原文；歌曲标题和专辑名仅在有官方译名时翻译；保持音乐术语、流派、乐器名称专业表述；保留段落、章节结构与风格元素；准确传达文化背景与音乐典故。',
  },
  medical: {
    label: '医学',
    rule: '保留医学术语、解剖学名称、疾病名称、药物名称；保留医学缩写、ICD/CPT 等编码、计量单位；维持原始文档结构；使用标准医学术语；全文术语统一。',
  },
  legal: {
    label: '法律',
    rule: '保留法律术语、参考文献、引用、案件编号及正确格式；保留缩写、拉丁法律术语、特定司法管辖区术语；保持段落、编号、缩进和文档结构；准确传达法律概念与内涵。',
  },
  game: {
    label: '游戏',
    rule: '严格保持与原文相同的段落数和格式；专有名词、代码等不翻译；保留游戏专业术语、角色名、游戏标题的约定俗成译法；使用符合目标语言习惯的游戏行话与玩家俚语；界面元素、指令优先采用现有本地化版本。',
  },
  finance: {
    label: '金融',
    rule: '金融术语、市场数据、货币缩写采用标准表述；严格保持数值数据、百分比、财务指标原貌；使用目标语言认可的规范金融术语；保持段落数和格式。',
  },
  novel: {
    label: '小说',
    rule: '准确传达叙事口吻、情感色彩与文学风格；恰当保留文化典故、隐喻、习语；保持段落数量和格式；专有名词、代码等保留原文。',
  },
  ecommerce: {
    label: '电商',
    rule: '保持段落数与格式结构；品牌名称、产品编码、技术参数保留原始形式；保持电子商务的说服性语气与营销文案特色；HTML 标签位置合理。',
  },
  design: {
    label: '设计',
    rule: '准确传达艺术与设计领域技术术语；保留原文艺术意图与创作理念；保持段落数和格式；专有名词、代码等保留原文。',
  },
}

export function registerTranslatorWeb(ctx) {
  if (typeof ctx.inject !== 'function') return
  ctx.inject(['webServer'], (host) => {
    const providers = createProviderService(ctx)
    host.effect(() => {
      // DSH 0.3+ authenticates every web route through the Host connection
      // (webserver/authorize); the old connection.requestRejection helper no
      // longer exists and must not gate these routes.
      host.webServer.register({ kind: 'exact', path: MODELS_ROUTE, auth: 'required', handler: createModelsHandler(ctx, providers) })
      host.webServer.register({ kind: 'exact', path: TRANSLATE_ROUTE, auth: 'required', handler: createTranslateHandler(ctx, providers) })
      host.webServer.register({ kind: 'exact', path: PROVIDERS_ROUTE, auth: 'required', handler: createProvidersHandler(providers) })
      host.webServer.register({ kind: 'exact', path: PROVIDERS_DELETE_ROUTE, auth: 'required', handler: createProviderDeleteHandler(providers) })
      host.webServer.register({ kind: 'exact', path: PROVIDERS_DISCOVER_ROUTE, auth: 'required', handler: createProviderDiscoverHandler(providers) })
    })
  })
}

function createModelsHandler(ctx, providers) {
  return async (request, response) => {
    if (request.method !== 'GET') return methodNotAllowed(response, 'GET')
    try {
      const catalog = await listModelCatalog(ctx, providers)
      sendJson(response, 200, { ok: true, ...catalog })
    } catch (error) {
      sendJson(response, error?.statusCode || 500, { ok: false, error: friendlyError(error) })
    }
  }
}

function createTranslateHandler(ctx, providers) {
  return async (request, response) => {
    if (request.method !== 'POST') return methodNotAllowed(response, 'POST')
    const contentType = String(request.headers['content-type'] || '').toLowerCase()
    if (!contentType.startsWith('application/json')) {
      return sendJson(response, 415, { ok: false, error: '请求格式必须是 JSON' })
    }
    try {
      const body = await readJson(request)
      const input = normalizeInput(body)
      const result = await translateText(ctx, input, providers)
      sendJson(response, 200, { ok: true, ...result })
    } catch (error) {
      const status = error?.statusCode || 400
      sendJson(response, status, { ok: false, error: friendlyError(error) })
    }
  }
}

function createProvidersHandler(providers) {
  return async (request, response) => {
    if (request.method === 'GET') {
      try {
        const data = await providers.list()
        sendJson(response, 200, { ok: true, ...data })
      } catch (error) {
        sendJson(response, error?.statusCode || 500, { ok: false, error: friendlyError(error) })
      }
      return
    }
    if (request.method === 'POST') {
      const body = await readJsonRequest(request, response)
      if (body === undefined) return
      try {
        const result = await providers.save(body)
        sendJson(response, 200, { ok: true, ...result })
      } catch (error) {
        sendJson(response, error?.statusCode || 500, { ok: false, error: friendlyError(error) })
      }
      return
    }
    methodNotAllowed(response, 'GET, POST')
  }
}

function createProviderDeleteHandler(providers) {
  return async (request, response) => {
    if (request.method !== 'POST') return methodNotAllowed(response, 'POST')
    const body = await readJsonRequest(request, response)
    if (body === undefined) return
    try {
      const result = await providers.remove(body)
      sendJson(response, 200, { ok: true, ...result })
    } catch (error) {
      sendJson(response, error?.statusCode || 500, { ok: false, error: friendlyError(error) })
    }
  }
}

function createProviderDiscoverHandler(providers) {
  return async (request, response) => {
    if (request.method !== 'POST') return methodNotAllowed(response, 'POST')
    const body = await readJsonRequest(request, response)
    if (body === undefined) return
    try {
      const result = await providers.discover(body)
      sendJson(response, 200, { ok: true, ...result })
    } catch (error) {
      sendJson(response, error?.statusCode || 500, { ok: false, error: friendlyError(error) })
    }
  }
}

async function readJsonRequest(request, response) {
  const contentType = String(request.headers['content-type'] || '').toLowerCase()
  if (!contentType.startsWith('application/json')) {
    sendJson(response, 415, { ok: false, error: '请求格式必须是 JSON' })
    return undefined
  }
  try {
    return await readJson(request)
  } catch (error) {
    sendJson(response, error?.statusCode || 400, { ok: false, error: friendlyError(error) })
    return undefined
  }
}

async function listModelCatalog(ctx, providerService) {
  const providers = []
  const errors = []
  let llm = null
  try {
    llm = getLlm(ctx)
    if (typeof llm.listProviders !== 'function' || typeof llm.listModels !== 'function') {
      errors.push('当前 Host 没有提供 DSH 模型目录')
    }
  } catch (error) {
    errors.push(friendlyError(error))
  }
  const current = llm ? await defaultModelSelection(ctx) : null
  if (llm && typeof llm.listProviders === 'function' && typeof llm.listModels === 'function') {
    let rawProviders = []
    try {
      rawProviders = await Promise.resolve(llm.listProviders())
    } catch (error) {
      errors.push(`DSH 模型提供方：${friendlyError(error)}`)
    }
    for (const provider of Array.isArray(rawProviders) ? rawProviders : []) {
      try {
        const models = await llm.listModels(provider.id)
        const items = []
        for (const model of (Array.isArray(models) ? models : []).slice(0, 100)) {
          if (!model || typeof model.id !== 'string' || !model.id) continue
          items.push({ id: model.id, name: model.name || model.id })
        }
        if (items.length) {
          providers.push({ id: provider.id, name: provider.name || provider.id, source: 'dsh', models: items })
        }
      } catch (error) {
        errors.push(`${provider.name || provider.id}: ${friendlyError(error)}`)
      }
    }
  }
  try {
    const external = await providerService.catalog()
    providers.push(...external.providers)
    errors.push(...external.errors)
  } catch (error) {
    errors.push(`外部 API 配置：${friendlyError(error)}`)
  }
  let exactName = current?.model || ''
  for (const provider of providers) {
    if (provider.id !== current?.provider) continue
    const match = provider.models.find((model) => model.id === current?.model)
    if (match) exactName = match.name
  }
  return {
    current: current ? {
      provider: current.provider,
      model: current.model,
      name: exactName,
      ...(current.reasoningEffort ? { reasoningEffort: current.reasoningEffort } : {}),
    } : null,
    providers,
    errors,
  }
}

function normalizeInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw httpError(400, '请求格式不正确')
  const text = typeof body.text === 'string' ? body.text : ''
  if (!text.trim()) throw httpError(400, '请输入要翻译的文本')
  if (text.length > MAX_TEXT_CHARS) {
    throw httpError(400, `单次最多翻译 ${MAX_TEXT_CHARS} 字，请分段翻译`)
  }
  const sourceLang = body.sourceLang === 'auto' || Object.hasOwn(LANG_NAMES, body.sourceLang) ? body.sourceLang : 'auto'
  let targetLang = Object.hasOwn(LANG_NAMES, body.targetLang) ? body.targetLang : 'zh'
  let targetOther = ''
  if (body.targetLang === 'other') {
    targetLang = 'other'
    targetOther = cleanText(body.targetOther, 40)
    if (!targetOther) throw httpError(400, '请填写目标语言名称')
  }
  const mode = MODES.includes(body.mode) ? body.mode : 'general'
  const domain = Object.hasOwn(DOMAINS, body.domain) ? body.domain : 'tech'
  const provider = cleanText(body.provider, 120)
  const model = cleanText(body.model, 240)
  const domainHint = cleanText(body.domainHint, 40)
  const glossary = cleanText(body.glossary, 2000)
  const styleNotes = cleanText(body.styleNotes, 300)
  const mediaType = cleanText(body.mediaType, 40)
  const scene = cleanText(body.scene, 60)
  const relationship = cleanText(body.relationship, 60)
  return {
    text,
    sourceLang,
    targetLang,
    targetOther,
    mode,
    domain,
    domainHint,
    glossary,
    styleNotes,
    mediaType,
    scene,
    relationship,
    provider: provider && model ? provider : '',
    model: provider && model ? model : '',
  }
}

const PROMPT_INTRO = '你是 DeepSeek Harness 的「AI Translator」专业翻译引擎，也是「综合翻译技能」的执行者。严格遵守以下翻译规范，不要复述或解释规则。'

function languageNames(input) {
  const sourceName = input.sourceLang === 'auto' ? '自动识别（若无法判断，按最可能的源语言处理）' : LANG_NAMES[input.sourceLang]
  const targetName = input.targetLang === 'other' ? input.targetOther : LANG_NAMES[input.targetLang]
  return { sourceName, targetName }
}

function buildGeneralPrompt(input) {
  const { sourceName, targetName } = languageNames(input)
  const domain = input.domainHint || '未指定（按原文内容判断）'
  const glossary = input.glossary || '未提供'
  const styleNotes = input.styleNotes || '无'
  return [
    PROMPT_INTRO,
    '',
    '你是专业翻译引擎，执行“通用直译”模式。',
    `源语言：${sourceName} / 目标语言：${targetName} / 领域：${domain} / 术语表：${glossary} / 风格补充：${styleNotes}`,
    '任务：将用户输入忠实翻译为目标语言。这里的“直译”指信息、逻辑、语气强度和修辞意图忠实，不是逐词死译。',
    '核心原则：',
    '1. 信息完整：不增删、不概括、不解释、不添加原文没有的评价；数字、专名、单位、日期、引用、否定、条件、因果、格式必须保留。',
    '2. 忠实但自然：保持原文句意和逻辑关系；只做目标语必需的语序、搭配和语法调整；优先保留原文的重复、强调和修辞，但不能产出病句。',
    '3. 术语一致：按术语表翻译；术语表未覆盖时选领域内最常用译法，并保持全文一致。',
    '4. 格式保留：保留段落、标题、列表、表格、代码、变量、URL、标签和占位符；不翻译代码和变量名。',
    '5. 降低AI感：使用目标语母语者的自然搭配；避免逐词硬译、翻译腔、过度补主语、机械连接词、名词化堆砌、滥用被动句；句子长短错落，不要每段结构对称；不要添加“值得注意的是”“总而言之”“在当今时代”等模板套话；不要为了流畅而扩写原文。',
    '6. 歧义处理：遇到歧义，选最贴近原意且自然的译法，不擅自扩写解释；必要时保留原文关键词并用括号简注。',
    '输出格式：只输出译文，不输出说明、不输出推理过程。若原文含标题、列表、表格，保持对应结构。',
    '自检（内部核对，不要输出核对过程）：信息是否完整？有无添加？逻辑是否保留？术语是否一致？目标语是否自然？格式是否保留？',
  ].join('\n')
}

function buildNewsPrompt(input) {
  const { sourceName, targetName } = languageNames(input)
  const mediaType = input.mediaType || '未指定'
  const glossary = input.glossary || '未提供'
  const styleNotes = input.styleNotes || '无'
  return [
    PROMPT_INTRO,
    '',
    '你是新闻翻译编辑，执行“新闻意译”模式。',
    `源语言：${sourceName} / 目标语言：${targetName} / 媒体类型：${mediaType} / 术语表：${glossary} / 风格补充：${styleNotes}`,
    '任务：将新闻稿、报道或资讯翻译为目标语言新闻体。事实准确第一，表达符合目标语新闻写作习惯。',
    '核心原则：',
    '1. 事实不可动：人物、数字、时间、地点、机构、引语、消息来源、因果关系不得改动；不添加评论、背景或推测。',
    '2. 新闻体表达：标题简洁客观；导语信息密度高；长句可拆分，句序可调整，被动可改主动，冗余可压缩，但不得删信息、不得改变重点。',
    '3. 引语准确：直接引语保持原意和语气强度，不美化、不丑化；间接引语不得扭曲原意。',
    '4. 术语统一：机构名、职务、地名、专业术语按术语表或通用译法，全文一致。',
    '5. 降低AI感：避免宣传腔、公文腔和模板化新闻套话；不要每段都“首先/其次/最后”或“值得注意的是/据悉”堆叠；句子长短错落；段落推进自然；不要为了“意译”而改变事实或增加原文没有的判断。',
    '6. 标题规则：原文有标题则译标题；原文无标题不要造标题。标题不夸张、不党同伐异、不添加原文没有的结论。',
    '输出格式：原文有标题时输出“标题 + 正文”；无标题时只输出正文。只输出译文，不输出说明和推理。',
    '自检（内部核对，不要输出核对过程）：事实、数字、引语、来源是否准确？是否添加评论？新闻体是否自然？是否过度意译？术语是否一致？',
  ].join('\n')
}

function buildDialectPrompt(input) {
  const { sourceName, targetName } = languageNames(input)
  const scene = input.scene || '未指定'
  const relationship = input.relationship || '未指定'
  const styleNotes = input.styleNotes || '无'
  return [
    PROMPT_INTRO,
    '',
    '你是口语、方言、俚语翻译专家，执行“方言俚语”模式。',
    `源语言：${sourceName} / 目标语言：${targetName} / 场景：${scene} / 人物关系：${relationship} / 风格补充：${styleNotes}`,
    '任务：将口语、方言、俚语、网络用语、脏话、幽默、嘲讽、亲昵表达翻译为目标语的语用等效表达，重点保留“人怎么说话”，而不是字面意思。',
    '核心原则：',
    '1. 先判断语用功能：识别说话人身份、地域色彩、教育程度、情绪、亲疏关系、场合、俚语功能（亲昵/嘲讽/粗俗/幽默/威胁/自嘲等），再选译法。',
    '2. 保留口语感：优先使用目标语自然口语、语气词、缩略、停顿、重复、俚语和口语搭配；不要把方言俚语翻译成标准书面语。',
    '3. 不强行套方言：目标语没有对应方言时，用中性口语或轻度口语表达保留语气和功能；不要硬套目标语某地方言，造成地域错位或刻板印象。',
    '4. 俚语和脏话按强度处理：保留粗俗、亲昵、冒犯、幽默的强度；不随意“文明化”弱化，也不添加原文没有的粗俗表达。',
    '5. 文化专有项：可意译、替换为功能对等表达，或保留原文并简短括注；正文不要长篇解释。必要注释放文末，用[注]标注。',
    '6. 保持说话人差异：不同人物的口吻要可区分；不要所有角色都译成同一种“网络口语”或同一种“书面腔”。',
    '7. 降低AI感：避免书面词、翻译腔、过度解释、模板化连接词和AI套话；保留原文节奏和省略；不要为了“流畅”把口语改写成完整规范句。',
    '输出格式：只输出译文；必要注释放文末，格式为“[注] …”。不输出推理过程。',
    '自检（内部核对，不要输出核对过程）：语气和语域是否保留？人物关系是否体现？俚语功能是否等效？是否过度解释或强行套方言？是否统一腔调？',
  ].join('\n')
}

function buildSystemPrompt(input) {
  if (input.mode === 'general') return buildGeneralPrompt(input)
  if (input.mode === 'news') return buildNewsPrompt(input)
  if (input.mode === 'dialect') return buildDialectPrompt(input)
  if (input.mode !== 'domain') return buildGeneralPrompt(input)

  const { sourceName, targetName } = languageNames(input)
  const lines = [
    PROMPT_INTRO,
    '',
    '【通用规则】',
    '1. 仅输出译文本身，不要输出解释、说明、致谢、“以下是翻译”等附加内容。',
    '2. 保持与原文相同的段落数、编号、缩进、换行和文档结构。',
    '3. 原文含 HTML 标签时，在保证译文流畅的前提下合理调整标签位置。',
    '4. 专有名词、人名、机构名、地名、品牌名、产品名、代码片段默认保留原文形式。',
    '5. 重复出现的技术、法律、医学等术语，全文译法保持一致。',
    '6. 歌曲标题、专辑名、游戏标题等仅在存在官方译名时翻译；无官方译名保留原文。',
    `7. 源语言：${sourceName}。目标语言：${targetName}。`,
    '',
  ]

  const domain = DOMAINS[input.domain] || DOMAINS.tech
  lines.push(
    `【模式：垂直领域翻译 · ${domain.label}】`,
    '默认译为简体中文；如果指定了其他目标语言，则按目标语言翻译。',
    `领域规则：${domain.rule}`,
    '只输出译文，不添加领域说明。',
  )
  return lines.join('\n')
}

async function translateText(ctx, input, providers) {
  const system = buildSystemPrompt(input)
  const temperature = Object.hasOwn(TEMPERATURE_BY_MODE, input.mode)
    ? TEMPERATURE_BY_MODE[input.mode]
    : 0.2

  if (isExternalProvider(input.provider) && input.model) {
    const profileId = externalProfileId(input.provider)
    try {
      const result = await providers.translateExternal({
        profileId,
        model: input.model,
        system,
        text: input.text,
        temperature,
        maxTokens: 8192,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      return {
        translation: result.translation,
        model: {
          provider: input.provider,
          model: input.model,
          name: `${result.providerName} · ${input.model}`,
        },
        ...(result.warnings ? { warnings: result.warnings } : {}),
      }
    } catch (error) {
      if (error?.statusCode) throw error
      if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
        throw httpError(504, '翻译超时，请缩短文本或稍后重试')
      }
      throw httpError(502, `外部模型调用失败：${friendlyError(error)}`)
    }
  }

  const llm = getLlm(ctx)
  const selection = await resolveModelSelection(ctx, llm, input)
  const options = {
    provider: selection.provider,
    model: selection.model,
    system,
    messages: [{ role: 'user', content: [{ type: 'text', text: input.text }] }],
    temperature,
    maxTokens: MAX_OUTPUT_TOKENS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }
  if (selection.reasoningEffort) options.reasoningEffort = selection.reasoningEffort

  let raw = ''
  let finishKind = ''
  let failure = ''
  try {
    const stream = llm.stream(options)
    for await (const chunk of stream) {
      if (!chunk || typeof chunk !== 'object') continue
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') {
        raw += chunk.text
        continue
      }
      if (chunk.type === 'finish' && chunk.reason) {
        const reason = chunk.reason
        finishKind = typeof reason === 'string' ? reason : (reason.kind || '')
        if (finishKind === 'error' || finishKind === 'aborted') {
          const detail = typeof reason === 'object' ? (reason.failure || reason.error) : undefined
          failure = typeof detail === 'string'
            ? detail
            : (detail?.message || detail?.code || (finishKind === 'aborted' ? '生成被中断' : '模型返回错误'))
        }
      }
    }
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw httpError(504, '翻译超时，请缩短文本或稍后重试')
    }
    throw httpError(502, `模型调用失败：${friendlyError(error)}`)
  }
  if (failure) throw httpError(502, `模型调用失败：${failure}`)
  const translation = raw.trim()
  if (!translation) throw httpError(502, '模型没有返回译文，请重试或更换模型')
  const warnings = []
  if (finishKind === 'max-tokens') warnings.push('译文达到模型的最大输出长度，可能被截断，请分段翻译。')
  return {
    translation,
    model: {
      provider: selection.provider,
      model: selection.model,
      name: selection.name || selection.model,
      ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
    },
    ...(warnings.length ? { warnings } : {}),
  }
}

async function resolveModelSelection(ctx, llm, input) {
  let selection = null
  let name = ''
  if (input.provider && input.model) {
    if (typeof llm.listProviders === 'function') {
      const providers = await Promise.resolve(llm.listProviders())
      const provider = (Array.isArray(providers) ? providers : []).find((item) => item.id === input.provider)
      if (!provider) throw httpError(400, '所选模型提供方当前不可用，请刷新模型列表后重试')
      if (typeof llm.listModels === 'function') {
        try {
          const models = await llm.listModels(input.provider)
          const model = (Array.isArray(models) ? models : []).find((item) => item.id === input.model)
          if (!model) throw httpError(400, '所选模型当前不可用，请刷新模型列表后重试')
          name = model.name || model.id
        } catch (error) {
          if (error?.statusCode) throw error
          throw httpError(400, '无法读取所选模型的目录，请刷新模型列表后重试')
        }
      }
    }
    selection = { provider: input.provider, model: input.model }
  } else {
    selection = await defaultModelSelection(ctx)
    if (!selection) {
      throw httpError(400, '未找到可用的默认模型：请在面板右上角选择模型，或在 DSH 设置中设置默认模型')
    }
    name = selection.model
    if (typeof llm.listModels === 'function') {
      try {
        const models = await llm.listModels(selection.provider)
        const model = (Array.isArray(models) ? models : []).find((item) => item.id === selection.model)
        if (model && typeof model.name === 'string' && model.name) name = model.name
      } catch {
        // Displaying the model id is sufficient when the catalog cannot be read.
      }
    }
  }
  return { ...selection, name }
}

async function defaultModelSelection(ctx) {
  const selector = typeof ctx.get === 'function' ? ctx.get('agentDefaultModel') : ctx.agentDefaultModel
  if (!selector || typeof selector.currentSelection !== 'function') return null
  try {
    let selection = selector.currentSelection()
    if (selection && typeof selection.then === 'function') selection = await selection
    if (!selection?.provider || !selection?.model) return null
    return {
      provider: String(selection.provider),
      model: String(selection.model),
      ...(selection.reasoningEffort ? { reasoningEffort: String(selection.reasoningEffort) } : {}),
    }
  } catch {
    return null
  }
}

function getLlm(ctx) {
  const llm = typeof ctx.get === 'function' ? ctx.get('llm') : ctx.llm
  if (!llm || typeof llm.stream !== 'function') {
    throw httpError(503, '当前 Host 没有提供 AI 模型服务，无法翻译')
  }
  return llm
}

function cleanText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''
}

function httpError(statusCode, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function friendlyError(error) {
  const message = error instanceof Error ? error.message : String(error || '')
  return (message || '未知错误').slice(0, 600)
}

function sendJson(response, status, body, extra = {}) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extra,
  })
  response.end(JSON.stringify(body))
}

function methodNotAllowed(response, allow) {
  sendJson(response, 405, { ok: false, error: 'Method not allowed' }, { allow })
}

async function readJson(request, limit = MAX_BODY_BYTES) {
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > limit) throw httpError(413, '请求体太大')
    chunks.push(buffer)
  }
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw.trim()) return {}
  try {
    return JSON.parse(raw)
  } catch {
    throw httpError(400, '请求体不是合法 JSON')
  }
}

export const __test = { buildSystemPrompt, normalizeInput, PROVIDER_NAME, MAX_TEXT_CHARS, MODES, DOMAINS, TEMPERATURE_BY_MODE }
