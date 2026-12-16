// node --test tests/pickup-mounted.test.cjs. Synthetic clock and hooks, no network or order execution.
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript')
const test = require('node:test'), assert = require('node:assert/strict')
const compile = fileName => {
  const r = ts.transpileModule(fs.readFileSync(fileName, 'utf8'), { fileName, reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } })
  assert.equal(r.diagnostics.length, 0)
  return r.outputText
}
const calendar = compile('features/keystone/domain/pickupWindows.ts')
const source = compile('features/storefront/components/CheckoutForm.tsx')
const tick = () => new Promise(resolve => setImmediate(resolve))
const iso = t => new Date('2026-' + t + 'Z').toISOString()
const orders = fs.readFileSync('features/keystone/mutations/onlineOrders.ts', 'utf8')
const resolver = ts.transpileModule(orders.slice(orders.indexOf('export async function cannabisPickupOptions'), orders.indexOf('function parseItems')), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const refusal = orders.match(/if \(!window\) throw new Error\("([^"]+)"\)/)[1]
async function mount(at, opens = 60, closes = 120, legacy = false) {
  let now = Date.parse(iso(at)), cursor, effects, tree, timer, listener, rejection
  const hooks = [], trace = { reads: 0, maintenance: 0, stops: [], ids: 0 }
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])) }
    static now() { return now }
  }
  const react = {
    useState(initial) {
      const i = cursor++
      if (!(i in hooks)) hooks[i] = initial
      return [hooks[i], v => { hooks[i] = typeof v === 'function' ? v(hooks[i]) : v }]
    },
    useRef(value) { return hooks[cursor++] ??= { current: value } },
    useMemo(fn) { return fn() },
    useEffect(fn, deps) {
      const i = cursor++, old = hooks[i]
      if (!old || deps.some((d,j) => d !== old.deps[j])) effects.push(() => {
        old?.cleanup?.(); hooks[i] = { deps, cleanup: fn() }
      })
    },
  }
  const noop = () => null
  const server = {}, domain = {}
  vm.runInNewContext(calendar, { exports: domain, Date: Clock })
  vm.runInNewContext(resolver, { exports: server, pickupSlots: domain.pickupSlots,
    releaseExpiredOrders: async () => { trace.maintenance++ },
    publicAuthority: async () => ({ premises: { timezone: 'America/Denver' },
      pack: { pickupEnabled: true, operatingStartMinute: opens, operatingEndMinute: closes, allowedTenderTypes: ['cash'] } }),
  })
  const modules = {
    react, 'react/jsx-runtime': require('react/jsx-runtime'), 'next/navigation': { useRouter: noop }, 'next/link': {},
    '../lib/bag': { useBag: () => ({ items: [], ready: false }) }, '../lib/format': { formatPrice: noop },
    '../lib/birth-date': {}, './AuthorizeNetCardFields': { useAcceptJs: noop },
    '../../keystone/domain/pickupWindows': domain,
    '../lib/api': { getPickupOptions: async () => {
      trace.reads++
      const result = JSON.parse(JSON.stringify(await server.cannabisPickupOptions(null, {}, {})))
      if (legacy) delete result.pickupHours
      return result
    } },
  }
  const exports = {}
  vm.runInNewContext(source, { exports, Error, Date: Clock, crypto: { randomUUID: () => String(++trace.ids) },
    require(name) { assert.ok(Object.hasOwn(modules,name), name); return modules[name] },
    document: { addEventListener(_,fn) { listener = fn }, removeEventListener() { listener = null } },
    setTimeout(fn, ms) { return timer = { fn, ms } }, clearTimeout(handle) { if (handle === timer) timer = null },
    FormData: class {
      constructor(form) { this.value = form.value }
      get(key) {
        if (key === 'pickupStart') return this.value
        // Stop on the first downstream form read. No identity, age, payment or order operations.
        trace.stops.push(this.value); throw Error(rejection || 'boundary')
      }
    },
  })
  function render() {
    cursor = 0; effects = []; tree = []
    function visit(n) {
      if (Array.isArray(n)) return n.forEach(visit)
      if (!n?.props) return
      tree.push(n); visit(n.props.children)
    }
    visit(exports.CheckoutForm({})); effects.forEach(fn => fn())
  }
  render(); await tick(); render()
  const value = () => tree.find(n => n.props.name === 'pickupStart').props.value
  const radios = () => tree.filter(n => n.props.role === 'radio')
  return { trace, value, radios, render, get timer() { return timer },
    at(t) { now = Date.parse(iso(t)) }, reject(message) { rejection = message },
    select(t) { radios().find(n => n.key === iso(t)).props.onClick(); render() },
    async visible() { listener?.(); await tick(); render() },
    async fire() { timer?.fn(); await tick(); render() },
    async submit() { await tree.find(n => n.type === 'form').props.onSubmit({ preventDefault() {}, currentTarget: { value: value() } }); render() },
    unmount() { hooks.forEach(h => h?.cleanup?.()) },
  }
}
const fall = '11-01T06:15', later = '11-01T06:15:01'
test('inclusive cutoff, then offset changes without silently replacing 01:00', async () => {
  const f = await mount(fall)
  assert.equal(f.value(), iso('11-01T07:00'))
  const first = f.radios()[0].props.children
  assert.equal(f.timer?.ms, 1)
  f.at(later); await f.fire()
  assert.equal(f.value(), ''); assert.ok(f.radios().every(n => !n.props['aria-checked']))
  const second = f.radios()[0].props.children
  assert.match(first, /GMT-6/); assert.match(second, /GMT-7/)
  await f.submit(); assert.deepEqual(f.trace.stops, [])
  f.select('11-01T08:00'); await f.submit(); assert.deepEqual(f.trace.stops, [iso('11-01T08:00')])
})
for (const [name, start, end, open, close] of [
  ['fall', fall, later, 60, 120], ['spring', '03-08T08:15', '03-08T08:15:01', 60, 240],
  ['overnight', '03-08T06:30', '03-08T07:01', 1320, 240],
]) test(name + ': submit checks fresh list even if timer did not fire', async () => {
  const f = await mount(start, open, close); assert.ok(f.value())
  f.at(end); await f.submit(); assert.deepEqual(f.trace.stops, []); assert.equal(f.value(), '')
  assert.equal(f.trace.ids, 1); assert.equal(f.trace.reads, 1)
})
for (const [name, start, end, expected] of [
  ['second fold', later, '11-01T07:01', '11-01T08:00'], ['spring', '03-08T08:00', '03-08T08:14', '03-08T09:00'],
]) test(name + ': still offered retains exact ISO', async () => {
  const f = await mount(start, 60, 240); f.at(end); await f.submit()
  assert.deepEqual(f.trace.stops, [iso(expected)]); assert.equal(f.trace.reads, 1); assert.equal(f.trace.maintenance, 1)
})
test('midnight rolls the calendar before a distant first cutoff', async () => {
  const f = await mount('03-08T06:59:59', 600, 720); const original = f.value()
  assert.equal(f.timer?.ms, 1001); f.at('03-08T07:00:00.001'); await f.fire()
  assert.equal(f.trace.reads, 1); assert.equal(f.value(), original)
})
test('later explicit time survives visibility refresh', async () => {
  const f = await mount(fall); f.select('11-01T08:30'); f.at(later); await f.visible()
  assert.equal(f.value(), iso('11-01T08:30')); assert.equal(f.radios()[0].key, iso('11-01T08:00'))
})
test('one options resolver / maintenance entry across timers, visibility, selection and submit', async () => {
  const f = await mount(fall); f.at(later); await f.fire(); await f.visible(); await f.visible()
  f.select('11-01T08:30'); await f.submit(); await f.visible(); await f.fire()
  assert.deepEqual([f.trace.reads, f.trace.maintenance], [1, 1]); assert.equal(f.trace.stops.length, 1)
  console.log('synthetic options calls:', f.trace.reads, 'maintenance boundary:', f.trace.maintenance)
})
test('server window rejection clears choice; clock cannot restore rejected ISO', async () => {
  const f = await mount(fall); const prior = f.value(); f.reject(refusal); await f.submit()
  assert.equal(f.value(), ''); await f.visible(); assert.equal(f.value(), '')
  assert.ok(!f.radios().some(n => n.key === prior)); assert.equal(f.trace.maintenance, 1)
  f.select('11-01T08:30'); assert.equal(f.value(), iso('11-01T08:30'))
})
test('spring forward skips missing 02:00 and requires explicit replacement', async () => {
  const f = await mount('03-08T08:15', 60, 240)
  assert.equal(f.value(), iso('03-08T09:00')); assert.match(f.radios()[0].props.children, /^3:00 AM/)
  f.at('03-08T08:15:01'); await f.fire(); assert.equal(f.value(), '')
  f.select('03-08T09:30'); await f.submit(); assert.deepEqual(f.trace.stops, [iso('03-08T09:30')])
  assert.equal(f.trace.maintenance, 1)
})
test('other rejection preserves current selection', async () => {
  const f = await mount(fall); const prior = f.value(); f.reject('other'); await f.submit()
  assert.equal(f.value(), prior); assert.equal(f.trace.maintenance, 1)
})
test('legacy response prunes stale start without inventing second fold', async () => {
  const f = await mount(fall, 60, 120, true); f.at(later); await f.visible()
  assert.equal(f.value(), ''); assert.ok(!f.radios().some(n => n.key === iso('11-01T08:00')))
})
