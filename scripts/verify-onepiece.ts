import assert from 'node:assert/strict'
import { buildOnePieceHistory, parseOnePieceSale, replaceOnePieceSalesCounts } from './onepiece-price-utils'
import { getOnePieceCatalog, getOnePiecePrices } from '../src/lib/onepiece'
import { isActiveTab, navItemsFor } from '../src/lib/nav'

const now = Date.parse('2026-09-04T12:00:00+09:00')
const raw = { date: '2026/09/03', price: 12000, condition: 'A', size: '' }
assert.equal(parseOnePieceSale(raw, 'card', now)?.price, 12000)
assert.equal(parseOnePieceSale({ ...raw, condition: 'PSA10' }, 'card', now), null)
assert.equal(parseOnePieceSale({ ...raw, condition: 'PSA10' }, 'psa10', now)?.price, 12000)
assert.equal(parseOnePieceSale(raw, 'psa10', now), null)
assert.equal(parseOnePieceSale({ ...raw, condition: 'PSA9' }, 'psa10', now), null)
assert.equal(parseOnePieceSale({ ...raw, condition: 'B' }, 'card', now)?.price, 12000)
assert.equal(parseOnePieceSale({ ...raw, condition: 'C' }, 'card', now)?.price, 12000)
assert.equal(parseOnePieceSale({ ...raw, condition: 'D' }, 'card', now)?.price, 12000)
assert.equal(parseOnePieceSale({ ...raw, price: NaN }, 'card', now), null)
assert.equal(parseOnePieceSale({ ...raw, size: '4個' }, 'box', now)?.price, 3000)
assert.equal(parseOnePieceSale({ ...raw, size: 'カートン' }, 'box', now), null)
assert.equal(parseOnePieceSale({ ...raw, size: '' }, 'box', now), null)
const sales = [{ date: '2026-09-03', price: 10000 }, { date: '2026-09-03', price: 12000 }, { date: '2026-09-02', price: 8000 }]
assert.equal(buildOnePieceHistory(sales, 3)[0].avg, 10000)
assert.equal(buildOnePieceHistory(sales, 3)[0].date, '2026-09-03')
assert.equal(buildOnePieceHistory(sales, 3)[0].sample_count, 3)
assert.equal(buildOnePieceHistory(sales).length, 0)
assert.equal(buildOnePieceHistory([...sales, { date: '2026-09-02', price: 10000 }])[0].sample_count, 4)
assert.equal(buildOnePieceHistory([...sales, { date: '2026-09-02', price: 10000 }], 6).length, 0)
assert.equal(buildOnePieceHistory(sales.slice(0, 2), 3).length, 0)
assert.equal(buildOnePieceHistory([...sales, { date: '2026-07-01', price: 999999 }], 3)[0].avg, 10000)
const boundarySales = [
  { date: '2026-09-03', price: 10000 },
  ...Array.from({ length: 3 }, () => ({ date: '2026-07-21', price: 10000 })),
  { date: '2026-07-20', price: 999999 },
]
assert.equal(buildOnePieceHistory(boundarySales)[0].avg, 10000)
assert.equal(buildOnePieceHistory(boundarySales)[0].sample_count, 4)
const thirtySales = [
  ...Array.from({ length: 30 }, () => ({ date: '2026-09-03', price: 10000 })),
  { date: '2026-09-02', price: 999999 },
]
assert.equal(buildOnePieceHistory(thirtySales)[0].avg, 10000)
assert.equal(buildOnePieceHistory(thirtySales)[0].sample_count, 30)
assert.equal(buildOnePieceHistory(thirtySales.slice(0, 6), 6)[0].sample_count, 6)
assert.deepEqual(replaceOnePieceSalesCounts(
  { '2026-08-31': 4, '2026-09-01': 99, '2026-09-02': 3 },
  [{ date: '2026-09-01', price: 1000 }, { date: '2026-09-01', price: 1200 }],
  '2026-09-01', '2026-09-03',
), { '2026-08-31': 4, '2026-09-01': 2 })
assert.deepEqual(replaceOnePieceSalesCounts(
  { '2026-08-31': 4, '2026-09-01': 99, '2026-09-02': 3 }, [], '2026-09-01', '2026-09-03',
), { '2026-08-31': 4 })
const { sets, products } = getOnePieceCatalog()
// Extra boosters use EB IDs; these must load their saved history just like OP IDs.
assert.ok(getOnePiecePrices('eb05-910479')?.history.length, 'EB-05 BOX prices must be readable')
assert.ok(getOnePiecePrices('eb05-911903')?.history.length, 'EB-05 card prices must be readable')
assert.equal(getOnePiecePrices('../eb05-910479'), null)
assert.ok(sets.length >= 5)
assert.equal(new Set(products.map(p => p.snkrdunk_id)).size, products.length)
for (const set of sets) {
  if (set.id !== 'promo') assert.match(set.release_date, /^\d{4}-\d{2}-\d{2}$/)
  assert.ok(products.some(p => p.set_id === set.id))
  if (set.id === 'st37' || set.id === 'st38') {
    const cards = products.filter(p => p.set_id === set.id)
    assert.equal(cards.length, 17)
    for (let i = 1; i <= 17; i++) {
      const no = `${set.id.toUpperCase()}-${String(i).padStart(3, '0')}`
      const card = cards.find(p => p.card_no === no)
      assert.ok(card && card.kind === 'card' && card.image_url, no)
      assert.ok(card.name.includes(`-P [${no}](スタートデッキ「${set.name}」)`), no)
    }
  } else if (set.id !== 'promo') {
    assert.equal(products.filter(p => p.set_id === set.id && p.kind === 'box').length, 1)
  }
}
assert.ok(products.every(p => sets.some(s => s.id === p.set_id)))
assert.equal(navItemsFor('/onepiece/cards').filter(n => isActiveTab(n, '/onepiece/cards')).length, 1)
assert.ok(navItemsFor('/onepiece').every(n => n.href.startsWith('/onepiece')))
assert.ok(navItemsFor('/').every(n => !n.href.startsWith('/onepiece')))
console.log(`ONE PIECE: sale filtering, BOX units, history, navigation, ${sets.length} sets / ${products.length} products OK`)
