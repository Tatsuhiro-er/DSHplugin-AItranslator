/**
 * External model API connections for AI Translator.
 *
 * Non-secret connection metadata lives in a small JSON file under the DSH home
 * directory. API keys are kept in the Host credential service as per-plugin
 * records, never written to that file and never sent back to the browser.
 */

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const EXTERNAL_PROVIDER_PREFIX = 'external:'

const MAX_PROVIDERS = 20
const MAX_MODELS = 200
const MAX_MODEL_LENGTH = 200
const MAX_NAME_LENGTH = 60
const MAX_BASE_URL_LENGTH = 2048
const MAX_API_KEY_LENGTH = 4096
const MAX_DISCOVERY_MODELS = 200
const DISCOVERY_TIMEOUT_MS = 25_000
const TRANSLATE_TIMEOUT_MS = 180_000
const DEFAULT_MAX_OUTPUT_TOKENS = 12_000

const PROTOCOLS = ['openai', 'anthropic', 'gemini']

/**
 * Presets are starting points for the add form. Users can edit every field,
 * choose another model list, or pick the custom OpenAI-compatible entry.
 */
export const PRESETS = [
  { id: 'openai', name: 'OpenAI', protocol: 'openai', baseUrl: 'https://api.openai.com/v1', keyRequired: true, keyUrl: 'https://platform.openai.com/api-keys' },
  { id: 'deepseek', name: 'DeepSeek', protocol: 'openai', baseUrl: 'https://api.deepseek.com', keyRequired: true, keyUrl: 'https://platform.deepseek.com/api_keys' },
  { id: 'anthropic', name: 'Anthropic Claude', protocol: 'anthropic', baseUrl: 'https://api.anthropic.com', keyRequired: true, keyUrl: 'https://console.anthropic.com/settings/keys' },
  { id: 'gemini', name: 'Google Gemini', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', keyRequired: true, keyUrl: 'https://aistudio.google.com/app/apikey' },
  { id: 'qwen', name: '通义千问 · 阿里云百炼', protocol: 'openai', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', keyRequired: true, keyUrl: 'https://bailian.console.aliyun.com/?apiKey=1' },
  { id: 'zhipu', name: '智谱 GLM', protocol: 'openai', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', keyRequired: true, keyUrl: 'https://open.bigmodel.cn/usercenter/apikeys' },
  { id: 'kimi', name: 'Moonshot Kimi', protocol: 'openai', baseUrl: 'https://api.moonshot.cn/v1', keyRequired: true, keyUrl: 'https://platform.moonshot.cn/console/api-keys' },
  { id: 'siliconflow', name: '硅基流动 SiliconFlow', protocol: 'openai', baseUrl: 'https://api.siliconflow.cn/v1', keyRequired: true, keyUrl: 'https://cloud.siliconflow.cn/account/ak' },
  { id: 'openrouter', name: 'OpenRouter', protocol: 'openai', baseUrl: 'https://openrouter.ai/api/v1', keyRequired: true, keyUrl: 'https://openrouter.ai/keys' },
  { id: 'xai', name: 'xAI Grok', protocol: 'openai', baseUrl: 'https://api.x.ai/v1', keyRequired: true, keyUrl: 'https://console.x.ai/' },
  { id: 'groq', name: 'Groq', protocol: 'openai', baseUrl: 'https://api.groq.com/openai/v1', keyRequired: true, keyUrl: 'https://console.groq.com/keys' },
  { id: 'mistral', name: 'Mistral AI', protocol: 'openai', baseUrl: 'https://api.mistral.ai/v1', keyRequired: true, keyUrl: 'https://console.mistral.ai/api-keys' },
  { id: 'together', name: 'Together AI', protocol: 'openai', baseUrl: 'https://api.together.xyz/v1', keyRequired: true, keyUrl: 'https://api.together.ai/settings/api-keys' },
  { id: 'ollama', name: 'Ollama（本机）', protocol: 'openai', baseUrl: 'http://localhost:11434/v1', keyRequired: false, keyUrl: 'https://ollama.com/' },
  { id: 'lmstudio', name: 'LM Studio（本机）', protocol: 'openai', baseUrl: 'http://localhost:1234/v1', keyRequired: false, keyUrl: 'https://lmstudio.ai/' },
  { id: 'custom', name: '自定义 OpenAI 兼容 API', protocol: 'openai', baseUrl: '', keyRequired: false, keyUrl: '' },
]

let writeQueue = Promise.resolve()

function withStoreLock(operation) {
  const run = writeQueue.then(operation, operation)
  writeQueue = run.catch(() => {})
  return run
}

export function providerKey(id) {
  return `dsh-translation-suite/provider-${id}`
}

export function isExternalProvider(providerId) {
  return typeof providerId === 'string' && providerId.startsWith(EXTERNAL_PROVIDER_PREFIX)
}

export function externalProfileId(providerId) {
  return isExternalProvider(providerId) ? providerId.slice(EXTERNAL_PROVIDER_PREFIX.length) : ''
}

export function dataFile() {
  const home = (process.env.DSH_HOME || '').trim() || join(homedir(), '.dsh')
  return join(home, 'dsh-translation-suite', 'providers.json')
}

export function createProviderService(ctx) {
  return {
    async list() {
      const store = await readStore()
      const providers = []
      for (const provider of store.providers) {
        const secret = await inspectApiKey(ctx, provider.id)
        providers.push(publicProvider(provider, secret))
      }
      return { providers, presets: PRESETS }
    },

    async save(body) {
      return withStoreLock(async () => {
        const store = await readStore()
        const idInput = typeof body?.id === 'string' ? body.id.trim() : ''
        const existingIndex = idInput ? store.providers.findIndex((item) => item.id === idInput) : -1
        if (idInput && existingIndex < 0) throw providerError(404, '该 API 服务不存在或已被删除')
        if (existingIndex < 0 && store.providers.length >= MAX_PROVIDERS) {
          throw providerError(400, `最多只能添加 ${MAX_PROVIDERS} 个 API 服务`)
        }
        const existing = existingIndex >= 0 ? store.providers[existingIndex] : undefined
        const input = normalizeProviderInput(body, { partialBase: false })
        const apiKey = cleanApiKey(body?.apiKey)
        if (apiKey && typeof body?.apiKey === 'string' && body.apiKey.length > MAX_API_KEY_LENGTH) {
          throw providerError(400, 'API Key 过长')
        }
        const clearKey = body?.clearApiKey === true
        if (apiKey || clearKey) {
          const credentials = getCredentials(ctx)
          if (!credentials || typeof credentials.modifyRecord !== 'function') {
            throw providerError(503, '当前 Host 未提供凭据存储服务，无法安全保存 API Key')
          }
        }
        const id = existing ? existing.id : makeId(store.providers)
        const now = new Date().toISOString()
        const provider = {
          id,
          ...input,
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        }
        if (existing) store.providers[existingIndex] = provider
        else store.providers.push(provider)
        await writeStore(store)

        try {
          if (apiKey) {
            const credentials = getCredentials(ctx)
            await credentials.modifyRecord(providerKey(id), async () => ({ kind: 'api-key', key: apiKey }))
          } else if (clearKey) {
            await deleteApiKey(ctx, id)
          }
        } catch (error) {
          throw providerError(503, `API Key 保存失败：${safeMessage(error)}`)
        }
        const secret = await inspectApiKey(ctx, id)
        return { provider: publicProvider(provider, secret) }
      })
    },

    async remove(body) {
      return withStoreLock(async () => {
        const id = typeof body?.id === 'string' ? body.id.trim() : ''
        if (!id) throw providerError(400, '缺少要删除的 API 服务')
        const store = await readStore()
        const index = store.providers.findIndex((item) => item.id === id)
        if (index < 0) throw providerError(404, '该 API 服务不存在或已被删除')
        store.providers.splice(index, 1)
        await writeStore(store)
        try {
          await deleteApiKey(ctx, id)
        } catch {
          // The provider is gone; a leftover credential record is harmless and
          // can be cleaned up on the next save attempt.
        }
        return { id }
      })
    },

    async discover(body) {
      const id = typeof body?.id === 'string' ? body.id.trim() : ''
      const store = await readStore()
      const existing = id ? store.providers.find((item) => item.id === id) : undefined
      const input = normalizeProviderInput(body, { partialBase: true })
      let apiKey = cleanApiKey(body?.apiKey)
      if (!apiKey && existing) {
        try {
          apiKey = await readApiKey(ctx, existing.id)
        } catch (error) {
          throw providerError(503, `读取已保存的 API Key 失败：${safeMessage(error)}`)
        }
      }
      const signal = AbortSignal.timeout(DISCOVERY_TIMEOUT_MS)
      const models = await discoverModels(input, apiKey, signal)
      return { models }
    },

    async translateExternal({ profileId, model, system, text, temperature, maxTokens, signal }) {
      const store = await readStore()
      const provider = store.providers.find((item) => item.id === profileId)
      if (!provider) throw providerError(400, '所选 API 服务不存在或已被删除，请刷新模型列表')
      if (!provider.models.includes(model)) {
        throw providerError(400, '所选模型不在该 API 服务的模型列表中，请刷新模型列表后重试')
      }
      let apiKey
      try {
        apiKey = await readApiKey(ctx, provider.id)
      } catch (error) {
        throw providerError(503, `读取 API Key 失败：${safeMessage(error)}`)
      }
      const result = await callExternalProvider(provider, model, apiKey, {
        system,
        text,
        temperature,
        maxTokens,
        signal,
      })
      return {
        ...result,
        providerName: provider.name,
      }
    },

    async catalog() {
      const store = await readStore()
      const providers = []
      const errors = []
      for (const provider of store.providers) {
        let secret = { set: false, hint: '' }
        try {
          secret = await inspectApiKey(ctx, provider.id)
        } catch (error) {
          errors.push(`${provider.name}：${safeMessage(error)}`)
        }
        providers.push({
          id: EXTERNAL_PROVIDER_PREFIX + provider.id,
          name: provider.name,
          source: 'external',
          protocol: provider.protocol,
          apiKeySet: secret.set,
          models: provider.models.map((model) => ({ id: model, name: model })),
        })
      }
      return { providers, errors }
    },
  }
}

export function providerError(statusCode, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function getCredentials(ctx) {
  try {
    return typeof ctx?.get === 'function' ? ctx.get('credentials') : ctx?.credentials
  } catch {
    return undefined
  }
}

async function inspectApiKey(ctx, id) {
  try {
    const record = await readKeyRecord(ctx, id)
    if (record?.kind === 'api-key' && typeof record.key === 'string' && record.key) {
      return { set: true, hint: maskKey(record.key) }
    }
  } catch {
    // A broken credential store must not hide the saved provider list.
  }
  return { set: false, hint: '' }
}

async function readKeyRecord(ctx, id) {
  const credentials = getCredentials(ctx)
  if (!credentials || typeof credentials.readRecord !== 'function') return undefined
  return credentials.readRecord(providerKey(id))
}

async function readApiKey(ctx, id) {
  const credentials = getCredentials(ctx)
  if (!credentials || typeof credentials.readRecord !== 'function') return ''
  const record = await credentials.readRecord(providerKey(id))
  return record?.kind === 'api-key' && typeof record.key === 'string' ? record.key : ''
}

async function deleteApiKey(ctx, id) {
  const credentials = getCredentials(ctx)
  if (!credentials || typeof credentials.deleteRecord !== 'function') return
  await credentials.deleteRecord(providerKey(id))
}

function maskKey(key) {
  return key.length >= 4 ? `••••${key.slice(-4)}` : '••••'
}

function cleanApiKey(value) {
  if (typeof value !== 'string') return ''
  const key = value.trim()
  if (!key) return ''
  if (key.length > MAX_API_KEY_LENGTH) throw providerError(400, 'API Key 过长')
  if (/[\u0000-\u001f\u007f]/.test(key)) throw providerError(400, 'API Key 含有非法字符')
  return key
}

function cleanText(value, maxLength, label) {
  if (typeof value !== 'string') throw providerError(400, `${label}不能为空`)
  const text = value.trim()
  if (!text) throw providerError(400, `${label}不能为空`)
  if (text.length > maxLength) throw providerError(400, `${label}过长`)
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) {
    throw providerError(400, `${label}含有非法字符`)
  }
  return text
}

function normalizeBaseUrl(value) {
  if (typeof value !== 'string' || !value.trim()) throw providerError(400, 'Base URL 不能为空')
  const raw = value.trim()
  if (raw.length > MAX_BASE_URL_LENGTH) throw providerError(400, 'Base URL 过长')
  let url
  try {
    url = new URL(raw)
  } catch {
    throw providerError(400, 'Base URL 格式不正确，需以 http:// 或 https:// 开头')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw providerError(400, 'Base URL 只支持 http:// 或 https://')
  }
  if (url.username || url.password) {
    throw providerError(400, '请不要把账号密码写进 Base URL，API Key 请填写在密钥栏')
  }
  if (url.search || url.hash) {
    throw providerError(400, 'Base URL 不应包含查询参数或 # 片段')
  }
  return raw.replace(/\/+$/, '')
}

function normalizeModels(value) {
  let rawList
  if (Array.isArray(value)) rawList = value
  else if (typeof value === 'string') rawList = value.split(/[\n,，]+/)
  else rawList = []
  const models = []
  const seen = new Set()
  for (const raw of rawList) {
    if (typeof raw !== 'string') continue
    const model = raw.trim()
    if (!model) continue
    if (model.length > MAX_MODEL_LENGTH) throw providerError(400, '模型 ID 过长')
    if (/[\u0000-\u001f\u007f]/.test(model)) throw providerError(400, '模型 ID 含有非法字符')
    if (seen.has(model)) continue
    seen.add(model)
    models.push(model)
    if (models.length > MAX_MODELS) throw providerError(400, `每个 API 服务最多保存 ${MAX_MODELS} 个模型`)
  }
  if (!models.length) throw providerError(400, '请至少填写或获取一个模型 ID')
  return models
}

function normalizeProviderInput(body, { partialBase = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw providerError(400, '请求格式不正确')
  const presetId = PRESETS.some((item) => item.id === body.preset) ? body.preset : 'custom'
  const preset = PRESETS.find((item) => item.id === presetId)
  const name = cleanText(body.name || preset.name, MAX_NAME_LENGTH, '服务名称')
  const protocol = PROTOCOLS.includes(body.protocol ?? preset.protocol) ? (body.protocol ?? preset.protocol) : ''
  if (!protocol) throw providerError(400, '不支持的 API 协议')
  const baseUrl = normalizeBaseUrl(body.baseUrl ?? preset.baseUrl)
  const models = partialBase ? [] : normalizeModels(body.models)
  if (!partialBase && !models.length) throw providerError(400, '请至少填写或获取一个模型 ID')
  return { name, protocol, baseUrl, preset: presetId, models }
}

function makeId(providers) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const id = 'p-' + randomUUID().replace(/-/g, '').slice(0, 10)
    if (!providers.some((item) => item.id === id)) return id
  }
  throw providerError(500, '无法生成 API 服务 ID')
}

function publicProvider(provider, secret) {
  return {
    id: provider.id,
    name: provider.name,
    protocol: provider.protocol,
    baseUrl: provider.baseUrl,
    preset: provider.preset,
    models: [...provider.models],
    apiKeySet: Boolean(secret?.set),
    apiKeyHint: secret?.hint || '',
    createdAt: provider.createdAt,
    updatedAt: provider.updatedAt,
  }
}

async function readStore() {
  let raw
  try {
    raw = await readFile(dataFile(), 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return { version: 1, providers: [] }
    throw providerError(500, `读取 API 服务配置失败：${safeMessage(error)}`)
  }
  try {
    const parsed = JSON.parse(raw)
    const providers = []
    for (const item of Array.isArray(parsed?.providers) ? parsed.providers : []) {
      if (!item || typeof item !== 'object') continue
      if (typeof item.id !== 'string' || !/^p-[a-z0-9]{6,40}$/.test(item.id)) continue
      if (!PROTOCOLS.includes(item.protocol)) continue
      if (typeof item.name !== 'string' || typeof item.baseUrl !== 'string') continue
      const models = Array.isArray(item.models)
        ? [...new Set(item.models.filter((model) => typeof model === 'string' && model))]
        : []
      if (!models.length) continue
      providers.push({
        id: item.id,
        name: item.name.slice(0, MAX_NAME_LENGTH),
        protocol: item.protocol,
        baseUrl: item.baseUrl.slice(0, MAX_BASE_URL_LENGTH),
        preset: typeof item.preset === 'string' ? item.preset : 'custom',
        models: models.slice(0, MAX_MODELS),
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
      })
    }
    return { version: 1, providers }
  } catch {
    throw providerError(500, 'API 服务配置文件已损坏，请修复或删除后重新添加')
  }
}

async function writeStore(store) {
  const file = dataFile()
  try {
    await mkdir(join(file, '..'), { recursive: true })
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`
    await writeFile(tmp, JSON.stringify(store, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 })
    await rename(tmp, file)
  } catch (error) {
    throw providerError(500, `保存 API 服务配置失败：${safeMessage(error)}`)
  }
}

function safeMessage(error) {
  const message = error instanceof Error ? error.message : String(error || '')
  return (message || '未知错误').slice(0, 300)
}

function redact(text, apiKey) {
  let output = String(text || '')
  if (apiKey) output = output.split(apiKey).join('[已隐藏]')
  return output
}

function joinUrl(baseUrl, suffix) {
  return baseUrl.replace(/\/+$/, '') + suffix
}

function openAIUrl(baseUrl, kind) {
  const base = baseUrl.replace(/\/+$/, '')
  const chatSuffix = '/chat/completions'
  const modelsSuffix = '/models'
  if (base.endsWith(chatSuffix)) {
    return kind === 'chat' ? base : base.slice(0, -chatSuffix.length) + modelsSuffix
  }
  if (base.endsWith(modelsSuffix)) {
    return kind === 'models' ? base : base.slice(0, -modelsSuffix.length) + chatSuffix
  }
  return joinUrl(base, kind === 'chat' ? chatSuffix : modelsSuffix)
}

function anthropicUrl(baseUrl, kind) {
  const base = baseUrl.replace(/\/+$/, '')
  const suffix = kind === 'chat' ? '/messages' : '/models'
  if (base.endsWith('/v1')) return base + suffix
  if (base.endsWith('/v1/messages')) return kind === 'chat' ? base : base.slice(0, -'/messages'.length) + '/models'
  if (base.endsWith('/v1/models')) return kind === 'models' ? base : base.slice(0, -'/models'.length) + '/messages'
  return joinUrl(base, '/v1' + suffix)
}

function geminiRoot(baseUrl) {
  return baseUrl.replace(/\/+$/, '').replace(/\/models$/, '')
}

function geminiUrl(baseUrl, kind, model) {
  const root = geminiRoot(baseUrl)
  if (kind === 'discover') return joinUrl(root, '/models')
  return `${joinUrl(root, '/models')}/${encodeURIComponent(model)}:generateContent`
}

function authHeaders(protocol, apiKey) {
  const headers = { accept: 'application/json' }
  if (apiKey) {
    if (protocol === 'openai') headers.authorization = `Bearer ${apiKey}`
    else if (protocol === 'anthropic') headers['x-api-key'] = apiKey
    else if (protocol === 'gemini') headers['x-goog-api-key'] = apiKey
  }
  if (protocol === 'anthropic') headers['anthropic-version'] = '2023-06-01'
  return headers
}

async function fetchResponse(url, init, { timeoutErrorStatus = 504, errorPrefix = '外部模型接口' } = {}) {
  let response
  try {
    response = await fetch(url, init)
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw providerError(timeoutErrorStatus, `${errorPrefix}请求超时，请检查网络或稍后重试`)
    }
    const cause = error?.cause?.code || error?.cause?.message
    throw providerError(502, `${errorPrefix}连接失败：${safeMessage(error)}${cause ? `（${cause}）` : ''}`)
  }
  const text = await response.text().catch(() => '')
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }
  return { response, text, data }
}

function upstreamErrorDetail(data, text, apiKey) {
  const candidates = [
    data?.error?.message,
    typeof data?.error === 'string' ? data.error : '',
    data?.message,
    data?.msg,
  ]
  let detail = candidates.find((item) => typeof item === 'string' && item.trim()) || ''
  if (!detail && text && !/^<!doctype|^<html/i.test(text.trim())) detail = text.trim().slice(0, 300)
  return redact(detail.trim() || '服务器未返回错误详情', apiKey)
}

function checkUpstream(fetched, profile, apiKey) {
  const { response, text, data } = fetched
  if (response.ok) {
    if (data?.error) {
      throw providerError(502, `${profile.name} 接口返回错误：${upstreamErrorDetail(data, text, apiKey)}`)
    }
    return fetched
  }
  throw providerError(
    502,
    `${profile.name} 接口返回错误（${response.status}）：${upstreamErrorDetail(data, text, apiKey)}`,
  )
}

function textFromOpenAIContent(content) {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : (typeof part?.text === 'string' ? part.text : '')))
      .join('')
  }
  return ''
}

async function discoverModels(profile, apiKey, signal) {
  let url
  if (profile.protocol === 'openai') url = openAIUrl(profile.baseUrl, 'models')
  else if (profile.protocol === 'anthropic') url = anthropicUrl(profile.baseUrl, 'models')
  else url = geminiUrl(profile.baseUrl, 'discover')
  const fetched = await fetchResponse(url, {
    method: 'GET',
    headers: authHeaders(profile.protocol, apiKey),
    signal,
  }, { errorPrefix: '获取模型列表' })
  checkUpstream(fetched, profile, apiKey)
  const { data } = fetched
  let items = []
  if (profile.protocol === 'openai') {
    items = Array.isArray(data?.data) ? data.data : []
  } else if (profile.protocol === 'anthropic') {
    items = Array.isArray(data?.data) ? data.data : []
  } else {
    items = Array.isArray(data?.models) ? data.models : []
  }
  const models = []
  const seen = new Set()
  for (const item of items) {
    let id = ''
    if (profile.protocol === 'gemini') {
      const name = typeof item?.name === 'string' ? item.name : ''
      if (!name) continue
      if (Array.isArray(item.supportedGenerationMethods)
        && !item.supportedGenerationMethods.includes('generateContent')) continue
      id = name.replace(/^models\//, '')
    } else {
      id = typeof item?.id === 'string' ? item.id : ''
    }
    id = id.trim()
    if (!id || id.length > MAX_MODEL_LENGTH || seen.has(id)) continue
    seen.add(id)
    models.push(id)
    if (models.length >= MAX_DISCOVERY_MODELS) break
  }
  if (!models.length) {
    throw providerError(502, '接口没有返回可用模型，请确认 Base URL 与 API Key，或手动填写模型 ID')
  }
  return models
}

async function postOpenAIChat(url, headers, body, { timeout, errorPrefix, profile, apiKey }) {
  let payload = { ...body }
  let fetched
  for (let attempt = 0; attempt < 3; attempt += 1) {
    fetched = await fetchResponse(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: timeout,
    }, { errorPrefix })
    const status = fetched.response.status
    if (fetched.response.ok || (status !== 400 && status !== 422)) return fetched
    const detail = upstreamErrorDetail(fetched.data, fetched.text, apiKey).toLowerCase()
    const unsupported = /unsupported|not supported|unrecognized|unknown|only the default|invalid/.test(detail)
    let changed = false
    if (unsupported && detail.includes('max_completion_tokens') && Object.hasOwn(payload, 'max_tokens')) {
      payload = { ...payload }
      payload.max_completion_tokens = payload.max_tokens
      delete payload.max_tokens
      changed = true
    } else if (unsupported && detail.includes('max_tokens') && Object.hasOwn(payload, 'max_completion_tokens')) {
      payload = { ...payload }
      payload.max_tokens = payload.max_completion_tokens
      delete payload.max_completion_tokens
      changed = true
    }
    if (unsupported && detail.includes('temperature') && Object.hasOwn(payload, 'temperature')) {
      payload = { ...payload }
      delete payload.temperature
      changed = true
    }
    if (!changed) return fetched
  }
  return fetched
}

async function callExternalProvider(profile, model, apiKey, { system, text, temperature, maxTokens, signal }) {
  const max = Number.isFinite(maxTokens) && maxTokens > 0 ? Math.floor(maxTokens) : DEFAULT_MAX_OUTPUT_TOKENS
  const timeout = signal || AbortSignal.timeout(TRANSLATE_TIMEOUT_MS)
  let url
  let body
  const headers = { 'content-type': 'application/json', ...authHeaders(profile.protocol, apiKey) }
  if (profile.protocol === 'openai') {
    url = openAIUrl(profile.baseUrl, 'chat')
    body = {
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: text },
      ],
      temperature,
      max_tokens: max,
      stream: false,
    }
  } else if (profile.protocol === 'anthropic') {
    url = anthropicUrl(profile.baseUrl, 'chat')
    body = {
      model,
      max_tokens: max,
      temperature,
      system,
      messages: [{ role: 'user', content: text }],
    }
  } else {
    url = geminiUrl(profile.baseUrl, 'chat', model)
    body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { temperature, maxOutputTokens: max },
    }
  }

  let fetched
  if (profile.protocol === 'openai') {
    fetched = await postOpenAIChat(url, headers, body, {
      timeout, errorPrefix: `${profile.name} `, profile, apiKey,
    })
  } else {
    fetched = await fetchResponse(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: timeout,
    }, { errorPrefix: `${profile.name} ` })
  }
  checkUpstream(fetched, profile, apiKey)
  const { data } = fetched

  let translation = ''
  let finish = ''
  if (profile.protocol === 'openai') {
    const choice = data?.choices?.[0]
    translation = textFromOpenAIContent(choice?.message?.content)
    if (!translation && typeof choice?.text === 'string') translation = choice.text
    finish = String(choice?.finish_reason || '')
  } else if (profile.protocol === 'anthropic') {
    const blocks = Array.isArray(data?.content) ? data.content : []
    translation = blocks
      .filter((block) => block?.type === 'text' && typeof block.text === 'string')
      .map((block) => block.text)
      .join('')
    finish = String(data?.stop_reason || '')
  } else {
    const candidate = data?.candidates?.[0]
    const parts = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : []
    let textParts = parts.filter((part) => typeof part?.text === 'string' && part.thought !== true)
    if (!textParts.length) textParts = parts.filter((part) => typeof part?.text === 'string')
    translation = textParts.map((part) => part.text).join('')
    finish = String(candidate?.finishReason || '')
    if (!translation && data?.promptFeedback?.blockReason) {
      throw providerError(502, `内容被 ${profile.name} 的安全策略阻止：${redact(String(data.promptFeedback.blockReason), apiKey)}`)
    }
  }

  translation = translation.trim()
  if (!translation) throw providerError(502, '模型没有返回译文，请重试或更换模型')
  const warnings = []
  if (finish === 'length' || finish === 'max-tokens' || finish === 'MAX_TOKENS') {
    warnings.push('译文达到模型的最大输出长度，可能被截断，请分段翻译。')
  }
  return {
    translation,
    ...(warnings.length ? { warnings } : {}),
  }
}

export const __test = {
  PRESETS,
  normalizeProviderInput,
  normalizeModels,
  normalizeBaseUrl,
  connectPresets: () => PRESETS.map((preset) => ({ ...preset })),
  callExternalProvider,
  discoverModels,
  openAIUrl,
  anthropicUrl,
  geminiUrl,
  authHeaders,
  upstreamErrorDetail,
}
