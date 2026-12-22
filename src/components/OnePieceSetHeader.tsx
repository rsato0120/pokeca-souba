import BoxSelector from './BoxSelector'
import PackImage from './PackImage'
import BoxReleaseStatus from './BoxReleaseStatus'
import { getOnePieceCatalog } from '@/lib/onepiece'
import type { OnePieceSet } from '@/types/onepiece'

export default function OnePieceSetHeader({ set }: { set: OnePieceSet }) {
  const { sets, products } = getOnePieceCatalog()
  const entries = products.filter(p => p.set_id === set.id)
  const box = entries.find(p => p.kind === 'box')
  const count = entries.filter(p => p.kind === 'card').length
  return <>
    <BoxSelector basePath="/onepiece/sets" current={set.id} marginTop={0} marginBottom={24}
      boxes={sets.map(s => ({ box_id: s.id, box_name: s.name, release_ym: s.release_date.slice(0, 7), release_date: s.release_date }))} />
    <div className="box-set-header">
      {box?.image_url && <PackImage src={box.image_url} alt={set.name} className="box-pack-art" />}
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', letterSpacing: '0.14em', marginBottom: 6 }}>
          {box ? 'BOX' : set.code} · 収録弾
        </div>
        <h1 style={{ fontFamily: 'var(--mincho)', fontWeight: 800, marginBottom: 10 }}>{set.name}</h1>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-faint)' }}>
          {set.release_date && <BoxReleaseStatus certainty="released" releaseDate={set.release_date} releaseYm={set.release_date.slice(0, 7)} />}
          <span>{count}枚収録（掲載中）</span>
        </div>
      </div>
    </div>
  </>
}
