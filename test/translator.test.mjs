import { test } from 'node:test'
import assert from 'node:assert/strict'
import { __test } from '../lib/translator.js'

const { buildSystemPrompt, normalizeInput, MODES, DOMAINS, TEMPERATURE_BY_MODE, MAX_TEXT_CHARS } = __test
const base = { text: 'hello', targetLang: 'zh' }
const norm = (extra = {}) => normalizeInput({ ...base, ...extra })
const promptOf = (extra = {}) => buildSystemPrompt(norm(extra))

test('mode registry contains only the four translation modes', () => {
  assert.deepEqual(MODES, ['general', 'news', 'dialect', 'domain'])
  assert.deepEqual(Object.keys(TEMPERATURE_BY_MODE).sort(), [...MODES].sort())
  for (const mode of MODES) {
    assert.equal(typeof TEMPERATURE_BY_MODE[mode], 'number')
    assert.ok(TEMPERATURE_BY_MODE[mode] >= 0 && TEMPERATURE_BY_MODE[mode] <= 1)
  }
  assert.ok(Object.keys(DOMAINS).length === 11)
})

test('unknown or missing mode falls back to general and new fields default to empty', () => {
  const input = norm({ mode: 'unknown-mode' })
  assert.equal(input.mode, 'general')
  for (const removed of ['bilingual', 'style', 'polish']) {
    assert.equal(norm({ mode: removed }).mode, 'general')
    assert.equal(promptOf({ mode: removed }), promptOf({ mode: 'general' }))
  }
  for (const field of ['domainHint', 'glossary', 'styleNotes', 'mediaType', 'scene', 'relationship']) {
    assert.equal(input[field], '')
  }
  assert.equal('style' in input, false)
  assert.equal('customStyle' in input, false)
  const fallback = normalizeInput({ ...base })
  assert.equal(fallback.mode, 'general')
})

test('general prompt follows the attachment: faithful but not word-for-word', () => {
  const prompt = promptOf({ mode: 'general' })
  assert.match(prompt, /你是专业翻译引擎，执行“通用直译”模式。/)
  assert.match(prompt, /源语言：自动识别（若无法判断，按最可能的源语言处理） \/ 目标语言：简体中文 \/ 领域：未指定（按原文内容判断） \/ 术语表：未提供 \/ 风格补充：无/)
  for (const point of [
    '这里的“直译”指信息、逻辑、语气强度和修辞意图忠实，不是逐词死译。',
    '1. 信息完整：', '2. 忠实但自然：', '3. 术语一致：', '4. 格式保留：', '5. 降低AI感：', '6. 歧义处理：',
    '输出格式：只输出译文，不输出说明、不输出推理过程。若原文含标题、列表、表格，保持对应结构。',
  ]) assert.ok(prompt.includes(point), `missing: ${point}`)
  assert.doesNotMatch(prompt, /undefined/)
})

test('general prompt renders supplied parameters and trims input', () => {
  const input = norm({
    mode: 'general', domainHint: ' 生物医药 ', glossary: '  mRNA=信使核糖核酸 ', styleNotes: ' 保持客观 ', targetLang: 'en', sourceLang: 'ja',
  })
  assert.equal(input.domainHint, '生物医药')
  assert.equal(input.glossary, 'mRNA=信使核糖核酸')
  assert.equal(input.styleNotes, '保持客观')
  const prompt = buildSystemPrompt(input)
  assert.ok(prompt.includes('源语言：日语 / 目标语言：英语 / 领域：生物医药 / 术语表：mRNA=信使核糖核酸 / 风格补充：保持客观'))
})

test('news prompt follows the attachment and enforces fact accuracy and headline rules', () => {
  const prompt = promptOf({ mode: 'news', mediaType: '财经通讯', glossary: 'Fed=美联储', styleNotes: '简洁' })
  assert.match(prompt, /你是新闻翻译编辑，执行“新闻意译”模式。/)
  assert.ok(prompt.includes('媒体类型：财经通讯 / 术语表：Fed=美联储 / 风格补充：简洁'))
  for (const point of [
    '任务：将新闻稿、报道或资讯翻译为目标语言新闻体。事实准确第一，表达符合目标语新闻写作习惯。',
    '1. 事实不可动：', '2. 新闻体表达：', '3. 引语准确：', '4. 术语统一：', '5. 降低AI感：', '6. 标题规则：',
    '输出格式：原文有标题时输出“标题 + 正文”；无标题时只输出正文。只输出译文，不输出说明和推理。',
  ]) assert.ok(prompt.includes(point), `missing: ${point}`)
  const defaults = promptOf({ mode: 'news' })
  assert.ok(defaults.includes('媒体类型：未指定 / 术语表：未提供 / 风格补充：无'))
})

test('dialect prompt follows the attachment and keeps pragmatic equivalence', () => {
  const prompt = promptOf({ mode: 'dialect', scene: '街头吵架', relationship: '陌生路人', styleNotes: '粗粝' })
  assert.match(prompt, /你是口语、方言、俚语翻译专家，执行“方言俚语”模式。/)
  assert.ok(prompt.includes('场景：街头吵架 / 人物关系：陌生路人 / 风格补充：粗粝'))
  for (const point of [
    '任务：将口语、方言、俚语、网络用语、脏话、幽默、嘲讽、亲昵表达翻译为目标语的语用等效表达，重点保留“人怎么说话”，而不是字面意思。',
    '1. 先判断语用功能：', '2. 保留口语感：', '3. 不强行套方言：', '4. 俚语和脏话按强度处理：', '5. 文化专有项：', '6. 保持说话人差异：', '7. 降低AI感：',
    '格式为“[注] …”',
  ]) assert.ok(prompt.includes(point), `missing: ${point}`)
  const defaults = promptOf({ mode: 'dialect' })
  assert.ok(defaults.includes('场景：未指定 / 人物关系：未指定 / 风格补充：无'))
})

test('removed legacy modes leave no prompt branches and domain keeps existing prompts', () => {
  const general = promptOf({ mode: 'general' })
  for (const removed of ['【模式：新闻双语对照】', '【模式：风格迁移】', '【模式：意译润色】', '社畜版', '辣妹版', '武士版']) {
    assert.equal(general.includes(removed), false)
    assert.equal(promptOf({ mode: 'style', style: 'office', customStyle: '盗贼口吻' }).includes(removed), false)
  }
  for (const domain of Object.keys(DOMAINS)) {
    const prompt = promptOf({ mode: 'domain', domain })
    assert.ok(prompt.includes(`【模式：垂直领域翻译 · ${DOMAINS[domain].label}】`))
    assert.ok(prompt.includes(`领域规则：${DOMAINS[domain].rule}`))
  }
})

test('normalizeInput validates required fields and truncates optional field lengths', () => {
  assert.throws(() => normalizeInput({ text: '' }), (err) => err.statusCode === 400)
  assert.throws(() => normalizeInput({ text: 'x'.repeat(MAX_TEXT_CHARS + 1) }), (err) => err.statusCode === 400)
  assert.throws(() => norm({ targetLang: 'other', targetOther: '  ' }), (err) => err.statusCode === 400)
  assert.doesNotThrow(() => norm({ mode: 'style', style: 'custom', customStyle: '' }))
  const other = norm({ targetLang: 'other', targetOther: ' Tiếng Việt ' })
  assert.equal(other.targetOther, 'Tiếng Việt')
  assert.ok(buildSystemPrompt(other).includes('目标语言：Tiếng Việt'))
  const long = norm({
    mode: 'dialect', domainHint: 'a'.repeat(50), glossary: 'g'.repeat(2100), styleNotes: 's'.repeat(400),
    mediaType: 'm'.repeat(50), scene: 'c'.repeat(70), relationship: 'r'.repeat(70),
  })
  assert.equal(long.domainHint.length, 40)
  assert.equal(long.glossary.length, 2000)
  assert.equal(long.styleNotes.length, 300)
  assert.equal(long.mediaType.length, 40)
  assert.equal(long.scene.length, 60)
  assert.equal(long.relationship.length, 60)
})
