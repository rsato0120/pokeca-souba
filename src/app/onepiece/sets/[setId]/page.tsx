import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import SiteHeader from '@/components/SiteHeader'
import OnePieceSetHeader from '@/components/OnePieceSetHeader'
import OnePieceSetCards from '@/components/OnePieceSetCards'
import { getOnePieceCatalog } from '@/lib/onepiece'
export const dynamicParams = false
export function generateStaticParams() { return getOnePieceCatalog().sets.map(s => ({ setId: s.id })) }
export async function generateMetadata({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params
  return { title: `${getOnePieceCatalog().sets.find(s => s.id === setId)?.name ?? '収録弾'} — ONE PIECE相場` }
}
export default async function Page({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params
  const { sets, products } = getOnePieceCatalog()
  const set = sets.find(s => s.id === setId)
  if (!set) notFound()
  const box = products.find(p => p.set_id === setId && p.kind === 'box')
  if (box) redirect('/onepiece/products/' + box.id)
  return <main className="wrap">
    <Link prefetch={false} href="/onepiece" style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-faint)', letterSpacing: '0.06em', display: 'inline-block', padding: '18px 0 10px' }}>← トップへ戻る</Link>
    <SiteHeader />
    <OnePieceSetHeader set={set} />
    <OnePieceSetCards setId={set.id} />
    <p className="source-note"><a href={set.official_url} target="_blank" rel="noreferrer">公式商品情報 ↗</a></p>
  </main>
}
