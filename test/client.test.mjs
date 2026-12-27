import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const clientFile = fileURLToPath(new URL('../client/client.js', import.meta.url))
const code = fs.readFileSync(clientFile, 'utf8')

function createReactRuntime() {
  const Fragment = Symbol('Fragment')
  const hookStore = new Map()
  const classStore = new Map()
  let hookState = null
  let pendingEffects = []
  let scheduled = false
  let root = null
  let lastTree = null

  class Component {
    constructor(props) { this.props = props; this.state = {} }
    setState(partial) {
      const next = typeof partial === 'function' ? partial(this.state, this.props) : partial
      this.state = { ...this.state, ...next }
      schedule()
    }
  }
  Component.prototype.isReactComponent = {}

  function depsChanged(prev, next) {
    if (!Array.isArray(prev) || !Array.isArray(next)) return true
    if (prev.length !== next.length) return true
    for (let i = 0; i < prev.length; i += 1) if (!Object.is(prev[i], next[i])) return true
    return false
  }

  function schedule() {
    if (scheduled) return
    scheduled = true
    queueMicrotask(() => { if (scheduled) flushRender() })
  }

  function useState(initial) {
    if (!hookState) throw new Error('useState outside render')
    const i = hookState.index++
    const hooks = hookState.hooks
    if (!(i in hooks)) hooks[i] = typeof initial === 'function' ? initial() : initial
    const setState = (next) => {
      const prev = hooks[i]
      const value = typeof next === 'function' ? next(prev) : next
      if (Object.is(value, prev)) return
      hooks[i] = value
      schedule()
    }
    return [hooks[i], setState]
  }

  function useRef(initial) {
    if (!hookState) throw new Error('useRef outside render')
    const i = hookState.index++
    const hooks = hookState.hooks
    if (!(i in hooks)) hooks[i] = { current: initial }
    return hooks[i]
  }

  function useCallback(fn, deps) {
    if (!hookState) throw new Error('useCallback outside render')
    const i = hookState.index++
    const hooks = hookState.hooks
    const prev = hooks[i]
    const nextDeps = Array.isArray(deps) ? deps.slice() : undefined
    if (!prev || depsChanged(prev.deps, nextDeps)) hooks[i] = { fn, deps: nextDeps }
    return hooks[i].fn
  }

  function useEffect(fn, deps) {
    if (!hookState) throw new Error('useEffect outside render')
    const i = hookState.index++
    const hooks = hookState.hooks
    const prev = hooks[i]
    const nextDeps = Array.isArray(deps) ? deps.slice() : undefined
    if (!prev || depsChanged(prev.deps, nextDeps)) {
      const target = { deps: nextDeps, cleanup: prev ? prev.cleanup : undefined }
      hooks[i] = target
      pendingEffects.push({ target, fn })
    }
  }

  function renderNode(node, path) {
    if (node === null || node === undefined || typeof node === 'boolean') return null
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) {
      return node.map((child, idx) => {
        const key = child && typeof child === 'object' && child.key !== undefined && child.key !== null
          ? 'k' + String(child.key) : '#' + idx
        return renderNode(child, path + '/' + key)
      }).filter((value) => value !== null)
    }
    if (typeof node !== 'object') return null
    const type = node.type
    const props = node.props || {}
    if (type === Fragment) return renderNode(props.children, path + '/f')
    if (typeof type === 'function') {
      let output
      if (type.prototype && type.prototype.isReactComponent) {
        let instance = classStore.get(path)
        if (!instance) { instance = new type(props); classStore.set(path, instance) }
        instance.props = props
        output = instance.render()
      } else {
        let hooks = hookStore.get(path)
        if (!hooks) { hooks = []; hookStore.set(path, hooks) }
        const previous = hookState
        hookState = { hooks, index: 0 }
        try { output = type(props) } finally { hookState = previous }
      }
      return renderNode(output, path + '/o')
    }
    return { type, props: { ...props, children: renderNode(props.children, path + '/c') } }
  }

  function flushRender() {
    scheduled = false
    lastTree = renderNode(root, 'root')
    const effects = pendingEffects
    pendingEffects = []
    for (const effect of effects) {
      if (typeof effect.target.cleanup === 'function') effect.target.cleanup()
      const cleanup = effect.fn()
      effect.target.cleanup = typeof cleanup === 'function' ? cleanup : undefined
    }
    return lastTree
  }

  const React = {
    createElement(type, props, ...children) {
      const p = { ...(props || {}) }
      if (children.length === 1) p.children = children[0]
      else if (children.length > 1) p.children = children
      return { type, props: p, key: p.key !== undefined ? p.key : null }
    },
    Fragment,
    Component,
    useState,
    useRef,
    useCallback,
    useEffect,
  }

  return {
    React,
    mount(element) { root = element; scheduled = false; flushRender() },
    async settle(turns = 10) {
      for (let i = 0; i < turns; i += 1) await new Promise((resolve) => setTimeout(resolve, 0))
    },
    tree: () => lastTree,
  }
}

function hosts(node, predicate, out = []) {
  if (node === null || node === undefined || typeof node === 'string') return out
  if (Array.isArray(node)) { for (const child of node) hosts(child, predicate, out); return out }
  if (typeof node !== 'object') return out
  if (predicate(node)) out.push(node)
  if (node.props && node.props.children !== undefined) hosts(node.props.children, predicate, out)
  return out
}

function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  return node.props ? textOf(node.props.children) : ''
}

test('client panel: four modes, per-mode options and payload, legacy modes removed', async () => {
  const runtime = createReactRuntime()
  const warnings = []
  const fetchCalls = []
  const localeState = { active: 'zh', missing: [] }
  const dictionaries = { zh: null, en: null }
  const subscribers = new Set()

  async function mockFetch(url, init = {}) {
    const target = String(url)
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : null
    fetchCalls.push({ url: target, method: init.method || 'GET', body })
    if (target.includes('/ai-translator/api/models')) {
      return { ok: true, status: 200, json: async () => ({ ok: true, current: null, providers: [] }) }
    }
    if (target.includes('/ai-translator/api/translate')) {
      return { ok: true, status: 200, json: async () => ({ ok: true, translation: '测试译文', model: { name: 'Mock Model' }, warnings: [] }) }
    }
    throw new Error('unexpected fetch: ' + target)
  }

  const sandbox = {
    window: {
      __ModuleLoader__: { load(def) { sandbox.__definition = def } },
      setTimeout,
      clearTimeout,
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      confirm: () => true,
    },
    document: {
      baseURI: 'http://localhost/',
      createElement: (tag) => ({ tagName: tag, style: {}, textContent: '', remove() {} }),
      head: { appendChild() {} },
      documentElement: { appendChild() {} },
      body: { appendChild() {} },
    },
    navigator: { clipboard: { writeText: async () => {} } },
    URL,
    fetch: mockFetch,
    console: { warn: (...args) => warnings.push(args.join(' ')), log() {}, error: (...args) => warnings.push(args.join(' ')) },
  }
  vm.createContext(sandbox)
  vm.runInContext(code, sandbox, { filename: 'client.js' })
  const definition = sandbox.__definition
  assert.ok(definition, 'client.js should call window.__ModuleLoader__.load')
  const loaded = definition.factory((name) => {
    if (name === 'react') return runtime.React
    throw new Error('unexpected require: ' + name)
  })

  const t = (key, params) => {
    const dict = dictionaries[localeState.active] || {}
    let text = dict[key]
    if (text === undefined) { localeState.missing.push(localeState.active + ':' + key); text = key }
    if (params) for (const name of Object.keys(params)) text = text.split('{' + name + '}').join(String(params[name]))
    return text
  }
  const registrations = {}
  const ctx = {
    effect(fn) { return fn() },
    locale: {
      register(ns, dicts) { dictionaries.zh = dicts.zh; dictionaries.en = dicts.en; return () => {} },
      bind() { return t },
      getSnapshot() { return { active: localeState.active } },
      subscribe(fn) { subscribers.add(fn); return () => subscribers.delete(fn) },
      setLocale(id) { localeState.active = id; for (const fn of subscribers) fn() },
    },
    slots: {
      inject(slot, fn) { return fn() },
      register(def, component) { registrations[def.name] = { def, component }; return () => {} },
    },
  }
  loaded.apply(ctx)
  const main = registrations.main
  assert.ok(main, 'main panel slot should be registered')
  runtime.mount(main.component())
  await runtime.settle()

  const tree = () => runtime.tree()
  const byId = (id) => hosts(tree(), (n) => n.props && n.props.id === id)[0]
  const chips = (className) => {
    const group = hosts(tree(), (n) => n.props && n.props.className === className)[0]
    assert.ok(group, 'missing mode group: ' + className)
    return hosts(group, (n) => n.type === 'button' && String(n.props.className || '').includes('ait-chip'))
  }
  const modeDesc = () => textOf(hosts(tree(), (n) => n.props && n.props.className === 'ait-modedesc')[0])
  const clickChip = async (label) => {
    const chip = chips('ait-modes').find((button) => textOf(button) === label)
    assert.ok(chip, 'missing mode chip: ' + label)
    chip.props.onClick()
    await runtime.settle()
  }
  const change = async (id, value) => {
    const node = byId(id)
    assert.ok(node, 'missing field: #' + id)
    node.props.onChange({ target: { value } })
    await runtime.settle()
  }

  // 1. Initial layout: exactly four mode chips, no legacy row.
  assert.deepEqual(chips('ait-modes').map((b) => textOf(b)), ['通用直译', '新闻意译', '方言俚语', '垂直领域'])
  assert.equal(hosts(tree(), (n) => n.props && String(n.props.className || '').includes('ait-modes-legacy')).length, 0)
  assert.equal(chips('ait-modes')[0].props['aria-pressed'], true)
  assert.equal(modeDesc(), dictionaries.zh.modeDesc_general)
  assert.ok(byId('ait-domain-hint'), 'general should show domain hint')
  assert.ok(byId('ait-glossary'), 'general should show glossary')
  assert.ok(byId('ait-style-notes'), 'general should show style notes')
  assert.equal(byId('ait-media-type'), undefined)
  assert.equal(byId('ait-scene'), undefined)
  assert.equal(byId('ait-domain'), undefined)
  assert.equal(fetchCalls[0].url, 'http://localhost/ai-translator/api/models')

  // 2. News mode: media type, glossary, style notes; no dialect-only fields.
  await clickChip('新闻意译')
  assert.equal(chips('ait-modes')[1].props['aria-pressed'], true)
  assert.equal(modeDesc(), dictionaries.zh.modeDesc_news)
  assert.ok(byId('ait-media-type'))
  assert.ok(byId('ait-glossary'))
  assert.ok(byId('ait-style-notes'))
  assert.equal(byId('ait-scene'), undefined)
  assert.equal(byId('ait-domain-hint'), undefined)
  await change('ait-media-type', '通讯社快讯')
  await change('ait-style-notes', '保持紧凑')
  await change('ait-glossary', 'WHO=世界卫生组织')

  // 3. Dialect mode: scene, relationship, style notes; no glossary or media type.
  await clickChip('方言俚语')
  assert.equal(chips('ait-modes')[2].props['aria-pressed'], true)
  assert.equal(modeDesc(), dictionaries.zh.modeDesc_dialect)
  assert.ok(byId('ait-scene') && byId('ait-relationship') && byId('ait-style-notes'))
  assert.equal(byId('ait-media-type'), undefined)
  assert.equal(byId('ait-glossary'), undefined)
  await change('ait-scene', '深夜便利店')
  await change('ait-relationship', '熟客与店员')
  await change('ait-style-notes', '带点关西腔')

  // 4. Domain mode: 11 domains, no optional free-text fields.
  await clickChip('垂直领域')
  assert.equal(modeDesc(), dictionaries.zh.modeDesc_domain)
  const domainSelect = byId('ait-domain')
  assert.ok(domainSelect)
  assert.deepEqual(Array.from(domainSelect.props.children, (option) => option.props.value), ['tech', 'academic', 'news', 'music', 'medical', 'legal', 'game', 'finance', 'novel', 'ecommerce', 'design'])
  await change('ait-domain', 'medical')
  assert.equal(byId('ait-domain').props.value, 'medical')
  assert.equal(byId('ait-scene'), undefined)
  assert.equal(byId('ait-glossary'), undefined)

  // 5. Back to general: no style controls or automatic language switch; choose Japanese explicitly.
  await clickChip('通用直译')
  assert.equal(byId('ait-style'), undefined)
  assert.equal(byId('ait-custom-style'), undefined)
  assert.equal(byId('ait-target-lang').props.value, 'zh')
  await change('ait-target-lang', 'ja')

  // 6. Back to news: values are retained, custom fields travel in the request payload.
  await clickChip('新闻意译')
  assert.equal(byId('ait-media-type').props.value, '通讯社快讯')
  assert.equal(byId('ait-glossary').props.value, 'WHO=世界卫生组织')
  assert.equal(byId('ait-style-notes').props.value, '带点关西腔')
  const textarea = hosts(tree(), (n) => n.type === 'textarea' && String(n.props.className || '').includes('ait-textarea'))[0]
  assert.ok(textarea)
  textarea.props.onChange({ target: { value: 'Breaking news' } })
  await runtime.settle()
  const translateButton = hosts(tree(), (n) => n.type === 'button' && String(n.props.className || '').split(' ').includes('ait-primary'))[0]
  assert.ok(translateButton, 'translate button should exist')
  await translateButton.props.onClick()
  await runtime.settle()
  const translateCall = fetchCalls.find((call) => call.url.endsWith('/ai-translator/api/translate'))
  assert.ok(translateCall, 'translate request should be sent')
  assert.deepEqual(translateCall.body, {
    text: 'Breaking news',
    sourceLang: 'auto',
    targetLang: 'ja',
    targetOther: '',
    mode: 'news',
    domain: 'medical',
    domainHint: '',
    glossary: 'WHO=世界卫生组织',
    styleNotes: '带点关西腔',
    mediaType: '通讯社快讯',
    scene: '深夜便利店',
    relationship: '熟客与店员',
  })
  const output = hosts(tree(), (n) => n.type === 'pre' && String(n.props.className || '').includes('ait-output-text'))[0]
  assert.ok(output, 'output should render')
  assert.equal(textOf(output), '测试译文')

  // 7. Switch the interface to English and walk through every mode label.
  const langButtons = hosts(tree(), (n) => n.type === 'button' && String(n.props.className || '').includes('ait-langbtn'))
  assert.deepEqual(langButtons.map((b) => textOf(b)), ['CH', 'EN'])
  langButtons[1].props.onClick()
  await runtime.settle()
  assert.deepEqual(chips('ait-modes').map((b) => textOf(b)), ['General (faithful)', 'News (sense-for-sense)', 'Dialect & slang', 'Domain'])
  for (const label of ['General (faithful)', 'Dialect & slang', 'Domain', 'News (sense-for-sense)']) {
    await clickChip(label)
  }
  assert.ok(byId('ait-media-type'), 'news options should render in English UI')
  assert.ok(byId('ait-glossary'))
  assert.ok(byId('ait-style-notes'))

  assert.deepEqual(localeState.missing, [], 'every used i18n key should exist in zh/en dictionaries')
  assert.deepEqual(warnings, [], 'no registration or runtime warnings')
  const removedKeys = ['modeLabelLegacy', 'mode_bilingual', 'mode_style', 'mode_polish', 'modeDesc_bilingual', 'modeDesc_style', 'modeDesc_polish', 'styleLabel', 'style_office', 'style_gyaru', 'style_samurai', 'style_custom', 'customStyleLabel', 'customStylePlaceholder', 'errCustomStyle']
  for (const locale of ['zh', 'en']) {
    for (const key of removedKeys) assert.equal(key in dictionaries[locale], false, locale + ' still has ' + key)
  }
})
