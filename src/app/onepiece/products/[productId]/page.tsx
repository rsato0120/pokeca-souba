import type { Metadata } from 'next'
import RelatedCards from '@/components/RelatedCards'
import OnePieceForecast from '@/components/OnePieceForecast'
import { onePieceCardName } from '@/lib/onepiece-name'
import { CardDetailHeader, CardMarketPanel, CardActions, ForecastScenario } from '@/components/CardDetailSections'
import XChartShare from '@/components/XChartShare'
import MercariLink from '@/components/MercariLink'
import SearchBar from '@/components/SearchBar'
import OnePieceSetHeader from '@/components/OnePieceSetHeader'
import BoxMarketSection from '@/components/BoxMarketSection'
import { summarizeVariant } from '@/lib/box-variant'
import { priceChangePctForDays } from '@/lib/price-change'
import CardCharts from '@/components/CardCharts'
import PriceForecastChart from '@/components/PriceForecastChart'
import WatchButton from '@/components/WatchButton'
import CardSentiment from '@/components/CardSentiment'
import CardViewCounter from '@/components/CardViewCounter'
import SinceLastVisitBadge from '@/components/SinceLastVisitBadge'
import PriceExtremesSummary from '@/components/PriceExtremesSummary'
import { onePieceMarketId } from '@/lib/market-links'
import { onePieceRawExtremes } from '@/lib/onepiece-market'
import { getOnePieceForecast } from '@/lib/onepiece'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import SiteHeader from '@/components/SiteHeader'
import CardCollectionControl from '@/components/CardCollectionControl'
import PriceHistoryChart from '@/components/PriceHistoryChart'
import { mercariAffiliateUrl, MERCARI_A8_IMPRESSION_URL } from '@/lib/bargains'
import { getOnePieceCatalog, getOnePiecePrices, onePieceShortName, onePieceRarity, isOnePiecePriceStale } from '@/lib/onepiece'
import DetailBargains from '@/components/DetailBargains'
import OnePieceImage from '@/components/OnePieceImage'
import OnePieceSetCards from '@/components/OnePieceSetCards'
import CardScorePanel from '@/components/CardScorePanel'
import { computeOnePieceScore } from '@/lib/onepiece-score'
import { getOnePieceDetailBargains } from '@/lib/detail-bargains'

export const dynamicParams = false
const productUrl = (id: string) => `https://pokeca-souba.vercel.app/onepiece/products/${id}`

export function generateStaticParams() { return getOnePieceCatalog().products.map(p => ({ productId: p.id })) }
export async function generateMetadata({ params }: { params: Promise<{ productId: string }> }): Promise<Metadata> {
  const { productId } = await params
  const product = getOnePieceCatalog().products.find(p => p.id === productId)
  if (!product) notFound()

  const title = `${onePieceShortName(product.name)}の相場・価格推移`
  const description = `${product.name}のスニダン成約相場。`
  const images = product.image_url ? [{ url: product.image_url, alt: product.name }] : []
  return {
    title,
    description,
    openGraph: {
      title, description, images, url: productUrl(product.id),
      siteName: '相場', locale: 'ja_JP', type: 'website',
    },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}
export default async function Page({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params
  const { products, sets } = getOnePieceCatalog()
  const product = products.find(p => p.id === productId)
  if (!product) notFound()
  const set = sets.find(s => s.id === product.set_id)!
  const prices = getOnePiecePrices(product.id)
  const latest = prices?.history[0]
  const forecast = getOnePieceForecast(product.id)
  const psa10 = prices?.psa10_history?.[0]
  const marketId = onePieceMarketId(product.id)
  const name = onePieceCardName(product.name)
  const related = products
    .filter(p => p.kind === 'card' && p.id !== product.id && onePieceCardName(p.name) === name)
    .map(p => ({
      id: onePieceMarketId(p.id),
      name,
      rarity: onePieceRarity(p),
      boxName: sets.find(s => s.id === p.set_id)?.name ?? p.set_id,
      image: p.image_url,
      price: getOnePiecePrices(p.id)?.history[0]?.avg ?? null,
    }))
    .sort((a, b) => (b.price ?? 0) - (a.price ?? 0))
    .slice(0, 5)
  const searchKeyword = set.id.startsWith('st') && product.card_no && onePieceRarity(product).endsWith('-P')
    ? `ワンピースカード ${product.card_no} パラレル`
    : product.kind === 'box'
    ? `ワンピースカード ${set.name} 未開封 BOX`
    : `ワンピースカード ${onePieceShortName(product.name)} ${product.card_no ?? ''}`.trim()
  const mercariUrl = mercariAffiliateUrl(`https://jp.mercari.com/search?keyword=${encodeURIComponent(searchKeyword)}&status=on_sale`)
  const yen = (value: number | undefined) => value == null ? '—' : `¥${value.toLocaleString('ja-JP')}`
  const tweetText = [onePieceShortName(product.name), latest ? `スニダン成約相場 ${yen(latest.avg)}（${latest.date}）` : '相場データを確認', productUrl(product.id), '#ワンピースカード #ワンピカード'].join('\n')
  const extremes = onePieceRawExtremes(prices)
  const investmentScore = computeOnePieceScore(prices, forecast)
  return <main className="wrap" style={product.kind === 'card' ? { maxWidth: '820px' } : undefined}>
    <Link prefetch={false} href="/onepiece" style={{ fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--ink-faint)', letterSpacing: '0.06em', display: 'inline-block', padding: '18px 0 10px' }}>← トップへ戻る</Link><SiteHeader />
    {product.kind === 'box' ? <>
      <OnePieceSetHeader set={set} />
      <BoxMarketSection boxId={product.id} boxName={set.name} msrp={null} shareText={tweetText}
        variants={[{ ...summarizeVariant('mixed', prices?.history ?? null, null, prices?.sales_by_day), ev: null }]}>
        <p className="source-note">スニダン実成約・1箱平均 {yen(latest?.avg)}{isOnePiecePriceStale(prices) && ' ・ 古い参考値です。'}</p>
        <CardCollectionControl cardId={'onepiece:' + product.id} hasPsa10={false} rawLabel="未開封BOX（箱）" />
        <WatchButton cardId={marketId} mid={latest?.avg ?? 0} />
        <MercariLink href={mercariUrl} className="pill" target="_blank" rel="sponsored nofollow noreferrer">メルカリで探す ↗</MercariLink>
        <p className="source-note">広告・アフィリエイトリンク</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={MERCARI_A8_IMPRESSION_URL} width="1" height="1" alt="" />
      </BoxMarketSection>
      <OnePieceSetCards setId={set.id} />
    </> : <>
      <div style={{ marginBottom: 30 }}><SearchBar basePath="/onepiece/products" cards={products.filter(p=>p.kind==='card').map(p=>({slug:p.id,card_name:onePieceShortName(p.name),rarity:onePieceRarity(p),box_name:sets.find(s=>s.id===p.set_id)?.name ?? '',up_pct:null}))} /></div>
      <SinceLastVisitBadge cardId={'onepiece:' + product.id} mid={latest?.avg ?? 0} seriesKey="snkrdunk" storageKey="onepiece-visit-v1" />
      <CardViewCounter cardId={marketId} />
      <CardDetailHeader
        name={name}
        related={<RelatedCards items={related} />}
        rarity={onePieceRarity(product)}
        artwork={<div className="pokecard holo" style={{ padding: 0, overflow: 'hidden' }}>
          <OnePieceImage product={product} className="detail-artwork" />
          <div className="no">{product.card_no} ・ {onePieceRarity(product)}</div>
        </div>}
        metadata={<>
          <Link prefetch={false} href={'/onepiece/sets/' + set.id} style={{ color: 'inherit', textDecoration: 'underline', textDecorationColor: 'var(--hair)' }}>{set.name}</Link>
          {' '}・ {product.card_no} ・ {set.release_date} 発売
        </>}
        forecast={forecast}
        accuracyHref="/onepiece/accuracy"
      >
        <CardMarketPanel avgSourceLabel="素体（スニーカーダンク 平均）" latestAvg={latest?.avg}
          latestPsa10={psa10?.psa10} latestPsa10Date={psa10?.date}
          cardWeekShown={priceChangePctForDays(prices?.history ?? [], 6, 8, 35, 4)}>
          {latest ? latest.date + ' 時点 ・ 素体価格はスニーカーダンクの実取引' + latest.sample_count + '件の平均' : '成約データを集計中です。'}
          {isOnePiecePriceStale(prices) && ' ・ 古い参考値です。'}
        </CardMarketPanel>
        <CardActions cardId={'onepiece:' + product.id} watchId={marketId} keyword={searchKeyword}
          currentMid={latest?.avg ?? 0} latestPsa10={psa10?.psa10} latestDate={latest?.date} latestPsa10Date={psa10?.date} onePiece />
        <XChartShare text={tweetText} title={product.name} fileName={product.id} />
      </CardDetailHeader>
    </>}
    <DetailBargains rows={getOnePieceDetailBargains(product.id).slice(0, 3)} />
    {product.kind === 'card' && <section style={{ marginBottom: 26 }}>
      {(prices?.history.length ?? 0) > 0 ? <CardCharts forecastChart={forecast ? <PriceForecastChart history={prices!.history} forecast={forecast.price_forecast} /> : null} historyChart={<PriceHistoryChart rawExtras={<PriceExtremesSummary extremes={extremes} mid={latest?.avg ?? 0} />} extremes={extremes ? { high: extremes.high.value, low: extremes.low.value } : null} history={prices!.history} psa10History={prices!.psa10_history} psa10ArchivedExtremes={prices!.psa10_archived_extremes} salesByDay={prices!.sales_by_day} psa10SalesByDay={prices!.psa10_sales_by_day} unit="枚" />} /> : <p className="op-empty">価格推移を表示できる成約データがまだ足りません。</p>}
      <p className="op-footnote">各日までの直近45日以内から新しい日順に30件を目安に集計。素体は状態A〜D、PSA10は鑑定済みPSA10のみを別々に集計し、BOXは複数箱の取引を1箱単価に換算しています。グラフは取得できた実成約から算出し、取引がない日を補完しません。</p>
    </section>}
    {investmentScore && <CardScorePanel score={investmentScore} />}
    {forecast ? <><ForecastScenario forecast={forecast} /><OnePieceForecast forecast={forecast} /></> : <p className="source-note">AI予想は履歴と直近の成約データが十分そろった商品から生成します。</p>}
    <CardSentiment cardId={marketId} ai={forecast ? { up: forecast.overall.up_pct, flat: forecast.overall.flat_pct, down: forecast.overall.down_pct } : null} />
    <details><summary className="pill">直近の相場記録</summary><div className="op-table-scroll"><table className="op-table"><thead><tr><th>成約日</th><th>平均</th><th>価格帯</th><th>算出件数</th></tr></thead><tbody>
      {prices?.history.slice(0, 10).map(r => <tr key={r.date}><td>{r.date}</td><td>{yen(r.avg)}</td><td>{yen(r.low)}〜{yen(r.high)}</td><td>{r.sample_count}件</td></tr>)}
    </tbody></table></div>{!latest && <p className="op-empty">記録なし</p>}</details>
    <p className="op-footnote">価格帯は採用成約の20〜80パーセンタイル。取得日時：{prices ? new Date(prices.fetched_at).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' }) : '未取得'}（日本時間）。{prices && !prices.complete ? '成約件数は取得できた期間のみの集計です。' : ''} <a href={set.official_url} target="_blank" rel="noreferrer">公式商品情報</a></p>
  </main>
}
