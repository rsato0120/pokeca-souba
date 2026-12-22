import { CardDetailHeader, CardMarketPanel, CardActions, ForecastScenario } from '@/components/CardDetailSections'
import XChartShare from '@/components/XChartShare'
import { cardShareUrl, mercariXShareUrl } from '@/lib/share-links'
import CardImage from '@/components/CardImage'
import { priceChangePctForDays } from '@/lib/price-change'
import { priceSeriesKey } from '@/lib/price-source'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getAllCards, getCardBySlug, getBoxById, getForecast, getPriceHistory, getPriceExtremes, getCardSlug } from '@/lib/data'
import { extremeHitToday } from '@/lib/extremes'
import type { Forecast } from '@/types/pokeca'
import PriceHistoryChart from '@/components/PriceHistoryChart'
import CardCharts from '@/components/CardCharts'
import PriceForecastChart from '@/components/PriceForecastChart'
import CardSentiment from '@/components/CardSentiment'
import SinceLastVisitBadge from '@/components/SinceLastVisitBadge'
import CardViewCounter from '@/components/CardViewCounter'
import RelatedCards, { type RelatedItem } from '@/components/RelatedCards'
import { pickRelated } from '@/lib/related'
import SiteHeader from "@/components/SiteHeader"
import OrderBook from '@/components/OrderBook'
import CardScorePanel from '@/components/CardScorePanel'
import { computeCardScore } from '@/lib/score'
import RangePosition from '@/components/RangePosition'
import { getMarketIndex, indexChangePct } from '@/lib/index-series'
import { midOf } from '@/lib/market'
import DetailBargains from '@/components/DetailBargains'
import { getPokemonDetailBargains } from '@/lib/detail-bargains'


// 市場との比較を「強い/弱い」の一語で済ませると、下げ相場で誤読される。
// 市場-6%・カード-2%は相対的には強いが、読み手が知りたいのは「このカードは下げている」こと。
// カード自身の方向（上げ/下げ）と、市場との差（pt）を分けて言い切る。
function relDescription(cardPct: number, rel: number): string {
  const gap = Math.abs(rel).toFixed(1)
  if (Math.abs(rel) <= 0.5) return 'このカードはほぼ市場並みの動きです。'
  if (rel > 0) {
    return cardPct >= 0
      ? `このカードは市場を${gap}pt 上回る値上がりです。`
      : `このカードも下げていますが、下げ幅は市場より${gap}pt 小さく、相対的に底堅い動きです。`
  }
  return cardPct <= 0
    ? `このカードは市場より${gap}pt 大きく下げています。`
    : `このカードは値上がりしていますが、上げ幅は市場より${gap}pt 小さいです。`
}


export async function generateMetadata(props: PageProps<'/cards/[cardId]'>): Promise<Metadata> {
  const { cardId } = await props.params
  const card = getCardBySlug(cardId)
  if (!card) return {}
  const forecast = getForecast(cardId)
  const box = getBoxById(card.box_id)
  const upPct = forecast?.overall.up_pct
  const low = forecast?.price_forecast.current_low
  const high = forecast?.price_forecast.current_high
  const priceStr = low && high ? `現在相場 ¥${low.toLocaleString()}〜¥${high.toLocaleString()}。` : ''
  const upStr = upPct !== undefined ? `上昇確率 ${upPct}%。` : ''
  const title = `${card.card_name} ${card.rarity} の相場予想`
  const description = `${card.card_name} ${card.rarity}（${box?.box_name ?? card.box_id}）のポケモンカード相場予想。${priceStr}${upStr}AI分析による根拠つき予想。`
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: card.image_url ? [{ url: card.image_url, width: 600, height: 837 }] : [],
    },
    twitter: { card: 'summary_large_image', title, description, images: card.image_url ? [card.image_url] : [] },
  }
}

export function generateStaticParams() {
  return getAllCards().map((card) => ({ cardId: getCardSlug(card) }))
}


const ARTWORK_LABEL: Record<string, string> = { original: '描き下ろし', reused: '流用', unknown: '—' }

// スタブfallback
function stubForecast(card_no: string, rarity: string): Forecast {
  return {
    card_no,
    rarity,
    generated_at: '',
    overall: { up_pct: 35, flat_pct: 45, down_pct: 20, reason: '予想データを準備中です。' },
    price_forecast: {
      current_low: 2500,
      current_high: 3500,
      m1_low: 2500,
      m1_high: 3500,
      m3_low: 2700,
      m3_high: 3800,
      m6_low: 2800,
      m6_high: 4000,
      up_low: 4000,
      up_high: 5000,
      down_low: 1800,
      down_high: 2500,
    },
    disclaimer:
      '本予想は AI が公開情報をもとに生成した参考情報であり、投資や売買を助言するものではありません。実際の取引価格は市場状況により変動します。売買の判断はご自身の責任で行ってください。',
  }
}

export default async function CardPage(props: PageProps<'/cards/[cardId]'>) {
  const { cardId } = await props.params
  const card = getCardBySlug(cardId)
  if (!card) notFound()

  const box = getBoxById(card.box_id)
  // 予想が未生成のカードはスタブで骨組みだけ描く。スタブの price_forecast は
  // ダミー値（¥2,500〜¥3,500）なので、**金額は絶対に表示しない**（実勢と誤読されるため）。
  const realForecast = getForecast(card.id)
  const isStub = realForecast == null
  const forecast: Forecast = realForecast ?? stubForecast(card.card_no, card.rarity)
  const priceHistory = getPriceHistory(card.id)

  const { overall, price_forecast } = forecast


  // 同じカードの別バージョン（左カラムの空きに置く）。価格は代表値の降順に並べたいので
  // 価格取得関数を渡す。履歴が無いカードは 0 として最後尾に落ちる。
  const priceOfCard = (c: typeof card): number => {
    const r = getPriceHistory(c.id)?.history?.[0]
    if (!r) return 0
    return r.avg != null ? Number(r.avg) : (Number(r.low) + Number(r.high)) / 2
  }
  const relatedItems: RelatedItem[] = pickRelated(card, getAllCards(), priceOfCard).map(c => {
    const p = priceOfCard(c)
    return {
      id: getCardSlug(c),
      name: c.card_name,
      rarity: c.rarity,
      boxName: getBoxById(c.box_id)?.box_name ?? c.box_id,
      image: c.image_url ?? null,
      price: p > 0 ? Math.round(p) : null,
    }
  })

  const latestRecord = priceHistory?.history?.[0] ?? null
  const latestAvg = latestRecord?.avg ?? null
  // avg の出所はカードごとに異なる（取引件数でスニダン/メルカリを切替）。
  // source を持たない旧レコードは断定せず中立ラベルにする。
  const avgSource = latestRecord?.source ?? null
  const avgSourceLabel =
    avgSource === 'snkrdunk' ? latestRecord?.price_basis === 'transaction_day' ? 'スニーカーダンク 実成約（日別）' : 'スニーカーダンク 素体平均'
    : avgSource === 'mercari' ? 'メルカリ 取引平均'
    : '取引平均'
  const avgSampleCount = latestRecord?.sample_count ?? null
  const latestDate = latestRecord?.date ?? null
  // 今日のスニダン取得が失敗(null)でも、履歴の直近の既知PSA10を表示する（チャートと整合）。
  // psa10 は薄商いだと数日前の成約が残るため、取得日ではなく最後の実成約日を明示する。
  const psa10Records = priceHistory?.psa10_history ?? priceHistory?.history ?? []
  const latestPsa10Record = psa10Records.find(r => r.psa10 != null) ?? null
  const latestPsa10 = latestPsa10Record?.psa10 ?? null
  const latestPsa10Date = latestPsa10Record?.psa10_as_of
    ?? Object.keys(priceHistory?.psa10_sales_by_day ?? {}).sort().at(-1)
    ?? latestPsa10Record?.date

  // AI投資スコアと予想の根拠。材料が足りないカードは null（枠ごと出さない）
  const cardScore = computeCardScore({
    card,
    forecast: realForecast,
    history: priceHistory?.history ?? [],
    extremes: getPriceExtremes(card.id),
  })

  // 全期間の高値・安値（履歴は90日で消えるので data/price-extremes.json から）
  const extremes = getPriceExtremes(card.id)
  const extremeHit = extremeHitToday(extremes, latestDate ?? undefined)
  const mdOf = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

  // ── 市場比（相対力） ──
  // このカードの7日変化率から、同じ期間の相場指数の変化率を引く。
  // 「市場が下げた中で耐えている」のか「市場に乗っただけ」なのかは、この差でしか言えない。
  // 比較先はまずその弾の指数、無ければ全体指数（弾の指数は同じ発売時期・同じ供給環境なので、
  // 全体と比べるより「この弾の中で強いか」が出る）。
  const records = priceHistory?.history ?? []
  const currentMid = latestRecord ? midOf(latestRecord) : 0
  const cardWeekChange = priceChangePctForDays(records, 6, 8, 35, 6)
  const benchmark = getMarketIndex(`box:${card.box_id}`) ?? getMarketIndex('all')
  const benchmarkPct = benchmark ? indexChangePct(benchmark, 7) : null
  // 汚染由来の飛び（画面の他の枠と同じ ±35% ガード）は表示にも相対力にも混ぜない
  const cardWeekShown =
    cardWeekChange != null && Math.abs(cardWeekChange) <= 35 ? cardWeekChange : null
  const relStrength =
    cardWeekShown != null && benchmarkPct != null ? cardWeekShown - benchmarkPct : null

  return (
    <div className="wrap" style={{ maxWidth: '820px' }}>
      <Link prefetch={false}
        href="/"
        style={{
          fontFamily: 'var(--mono)',
          fontSize: '12px',
          color: 'var(--ink-faint)',
          letterSpacing: '0.06em',
          display: 'inline-block',
          padding: '18px 0 10px',
        }}
      >
        ← トップへ戻る
      </Link>
      <SiteHeader />

      <div className="searchbar" style={{ marginBottom: '30px' }}>
        <input type="text" placeholder="カード名で検索" defaultValue={card.card_name} />
        <button>予想する</button>
      </div>

      {/* この端末に前回訪問の記録があれば「あなたが前回見た時からいくら動いたか」を出す。
          スナップショットの基準はトップと同じ履歴の代表値（avg優先）にすること */}
      <SinceLastVisitBadge
        cardId={card.id}
        mid={latestRecord ? midOf(latestRecord) : 0}
        seriesKey={priceSeriesKey(priceHistory?.history ?? [])}
      />

      {/* 「このカードを何人が見ているか」＝トップの みんなの注目ランキング と同じ数字。
          このページを開いたこと自体がその数字を作る（1カード・1日・1訪問者につき1） */}
      <CardViewCounter cardId={card.id} />

      {/* ── カード + バーディクト ── */}
      <CardDetailHeader
        name={card.card_name}
        rarity={card.rarity}
        artwork={
          <div className="pokecard holo" style={{ padding: card.image_url ? '0' : undefined, overflow: 'hidden' }}>
            {card.image_url ? (

              <CardImage
                src={card.image_url}
                alt={`${card.card_name} ${card.rarity}`}
                referrerPolicy="no-referrer"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div className="ph">
                <span className="big">{card.card_name}</span>
                <span>カード画像</span>
              </div>
            )}
            <div className="no">{card.card_no} ・ {card.rarity}</div>
          </div>
        }
        related={<RelatedCards items={relatedItems} />}
        metadata={<>
            <Link prefetch={false}
              href={`/boxes/${card.box_id}`}
              style={{ color: 'inherit', textDecoration: 'underline', textDecorationColor: 'var(--hair)' }}
            >
              {box?.box_name ?? card.box_id}
            </Link>{' '}・{' '}
            <span style={{ color: 'var(--ink-dim)' }}>
              {card.card_spec.type} / {card.card_spec.hp > 0 ? `HP${card.card_spec.hp}` : 'HP未確認'}
            </span>{' '}
            ・ {box?.release_ym ?? '—'} 発売 ・ illus. {card.materials.collector.illustrator}
        </>}
        forecast={realForecast}
        accuracyHref="/accuracy"
      >
        <CardMarketPanel
          avgSourceLabel={avgSourceLabel}
          latestAvg={latestAvg}
          latestPsa10={latestPsa10}
          latestPsa10Date={latestPsa10Date}
          cardWeekShown={cardWeekShown}
          comparison={<>
            {relStrength != null && benchmark && benchmarkPct != null && cardWeekShown != null && (
              <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--ink-dim)', lineHeight: 1.7, marginTop: 'var(--sp-2)' }}>
                同期間の{benchmark.key === 'all' ? '相場全体' : `「${benchmark.label}」`}は
                <strong style={{ color: benchmarkPct >= 0 ? 'var(--up)' : 'var(--down)' }}>
                  {benchmarkPct >= 0 ? '+' : ''}{benchmarkPct.toFixed(1)}%
                </strong>
                。{relDescription(cardWeekShown, relStrength)}
              </div>
            )}
          </>}
        >
          {latestDate && <>{latestDate.replace(/-/g, '/')} 時点</>}
          {avgSource === 'snkrdunk' && (
            <> ・ 素体価格はスニーカーダンクの実取引{avgSampleCount != null ? `${avgSampleCount}件` : ''}の平均</>
          )}
          {avgSource === 'mercari' && <> ・ 素体価格はメルカリ成約の20〜80パーセンタイル平均</>}
          {avgSource == null && <> ・ 素体価格はメルカリ成約またはスニーカーダンク実取引の平均</>}
          {' '}・ 毎日取得を試行（取得できない日は前回の価格・日付を維持）
        </CardMarketPanel>
        {latestRecord && <OrderBook latest={latestRecord} prev={records[1] ?? null} />}
        <CardActions cardId={cardId} keyword={`${card.card_name} ${card.rarity} ${box?.box_name ?? ''}`} currentMid={currentMid}
          latestPsa10={latestPsa10} latestDate={latestDate} latestPsa10Date={latestPsa10Date} />

          {/* Xシェアボタン */}
          {(() => {
            const mercariShareUrl = mercariXShareUrl(card.id)
            const tweetText = [
              `${mercariShareUrl ? 'PR ' : ''}【ポケカ相場】${card.card_name} ${card.rarity}（${box?.box_name ?? card.box_id}）`,
              latestRecord ? `素体 ¥${Math.round(currentMid).toLocaleString()}（${latestDate?.replace(/-/g, '/')}時点）` : '素体 相場データ取得中',
              latestPsa10 != null
                ? `PSA10 ¥${latestPsa10.toLocaleString()}${latestPsa10Date ? `（${latestPsa10Date.replace(/-/g, '/')}成約まで）` : ''}`
                : 'PSA10 データなし',
              `#ポケカ #ポケカ相場`,
              cardShareUrl(card.id),
              ...(mercariShareUrl ? [`メルカリ（PR） ${mercariShareUrl}`] : []),
            ].join('\n')
            return (
              <XChartShare text={tweetText} title={`${card.card_name} ${card.rarity}（${box?.box_name ?? card.box_id}）`} fileName={cardId} />
            )
          })()}
      </CardDetailHeader>

      <DetailBargains rows={getPokemonDetailBargains(cardId).slice(0, 3)} />

      {/* ── 価格推移＋AI予想（素体/PSA10タブ） ── */}
      {/* グラフはタブで切り替える。統合はしない（CardCharts.tsx のコメント参照）。
          以前は同じページの離れた位置に似たグラフが2枚あり、どちらを見ればいいのか
          分からない状態だった。 */}
      {priceHistory && (priceHistory.history.length > 0 || psa10Records.length > 0) && (
        <div style={{ marginBottom: '26px' }}>
          <CardCharts
            forecastChart={realForecast ? <PriceForecastChart history={priceHistory.history} forecast={price_forecast} /> : null}
            historyChart={
              <PriceHistoryChart
                rawExtras={
                  <>
                  {/* 全期間の高値・安値。当日更新なら見出しにバッジを出す */}
                  {extremes && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                        fontSize: '12px',
                        color: 'var(--ink-dim)',
                        marginBottom: '10px',
                      }}
                    >
                      <span>
                        最高 <strong style={{ color: 'var(--up)' }}>¥{extremes.high.value.toLocaleString()}</strong>
                        <span style={{ color: 'var(--ink-faint)' }}>（{mdOf(extremes.high.date)}）</span>
                      </span>
                      <span style={{ color: 'var(--hair)' }}>|</span>
                      <span>
                        最安 <strong style={{ color: 'var(--down)' }}>¥{extremes.low.value.toLocaleString()}</strong>
                        <span style={{ color: 'var(--ink-faint)' }}>（{mdOf(extremes.low.date)}）</span>
                      </span>
                      {extremeHit && (
                        <span
                          style={{
                            fontFamily: 'var(--mono)',
                            fontSize: '11px',
                            letterSpacing: '0.06em',
                            padding: '2px 8px',
                            borderRadius: '3px',
                            color: 'var(--on-accent)',
                            background: extremeHit === 'high' ? 'var(--up)' : 'var(--down)',
                          }}
                        >
                          {extremeHit === 'high' ? '🔺 本日 最高値更新' : '🔻 本日 最安値更新'}
                        </span>
                      )}
                      <span style={{ fontSize: '11px', color: 'var(--ink-faint)' }}>
                        （{mdOf(extremes.since)}以降の計測）
                      </span>
                    </div>
                  )}

                  {/* 高値・安値の「数字」だけでは水準感が出ないので、いま値幅のどこにいるかを帯で出す */}
                  {extremes && <RangePosition extremes={extremes} mid={currentMid} />}
                  </>
                }
                psa10ArchivedExtremes={priceHistory.psa10_archived_extremes}
                history={priceHistory.history}
                psa10History={psa10Records}
                movingAverages={latestRecord?.price_basis !== 'transaction_day'}
                extremes={extremes ? { high: extremes.high.value, low: extremes.low.value } : null}
                salesByDay={priceHistory.sales_by_day}
                psa10SalesByDay={priceHistory.psa10_sales_by_day}
              />
            }
          />
        </div>
      )}

      {/* 予想が未生成のカードでは総合シナリオを出さない。stubForecast の
          up35/flat45/down20 は骨組み用の固定値で、棒にすると未生成カードが
          全部同じ配分で並び、生成済みと区別が付かなくなる。 */}
      {isStub ? (
        <div className="source-note" style={{ marginBottom: '26px' }}>
          このカードのAI予想はまだ生成されていません（毎日の自動更新で作成されます）。
        </div>
      ) : (
        <>
        {cardScore && <CardScorePanel score={cardScore} />}

        <ForecastScenario forecast={forecast} />
        </>
      )}

      {/* ── みんなの予想（投票・Supabase） ── */}
      <CardSentiment cardId={cardId} ai={{ up: overall.up_pct, flat: overall.flat_pct, down: overall.down_pct }} />

      {/* ── イラスト情報 ──
          旧「EVIDENCE · 予想の根拠データ」。6項目のうち 絵師人気・キャラ人気・品薄度・
          再録状況の4つは AI投資スコアの内訳（CardScorePanel）に**重み付きで**入ったため、
          同じ値を素のまま二度出す枠になっていた。スコアに含まれない
          イラストレーター名と描き下ろし/流用だけを残す。 */}
      <div style={{ marginBottom: '24px' }}>
        <h2
          style={{
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            color: 'var(--ink-faint)',
            letterSpacing: '0.14em',
            marginBottom: '14px',
            fontWeight: 500,
          }}
        >
          ILLUSTRATION · イラスト情報
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 36px' }}>
          {[
            { k: 'イラストレーター', v: card.materials.collector.illustrator, accent: 'collector' },
            { k: 'イラスト', v: ARTWORK_LABEL[card.materials.collector.artwork_type], accent: 'collector' },
          ].map(({ k, v, accent }) => (
            <div
              key={k}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                fontSize: '13px',
                padding: '10px 0',
                borderBottom: '1px solid var(--hair)',
              }}
            >
              <span style={{ color: 'var(--ink-faint)' }}>{k}</span>
              <span
                style={{
                  fontFamily: 'var(--mono)',
                  fontSize: '12px',
                  color: accent === 'collector' ? 'var(--accent)' : 'var(--ink)',
                }}
              >
                {v}
              </span>
            </div>
          ))}
        </div>
      </div>


      {forecast.generated_at && (() => {
        // UTC → JST(+9h) に変換して日付表示
        const jst = new Date(new Date(forecast.generated_at).getTime() + 9 * 60 * 60 * 1000)
        const dateStr = jst.toISOString().slice(0, 10).replace(/-/g, '.')
        return (
          <div
            style={{
              fontFamily: 'var(--mono)',
              fontSize: '11px',
              color: 'var(--ink-faint)',
              letterSpacing: '0.04em',
              marginBottom: '14px',
            }}
          >
            予想生成 {dateStr}（JST）
          </div>
        )
      })()}

      <div className="disclaimer">{forecast.disclaimer}</div>
    </div>
  )
}
