import MercariLink from '@/components/MercariLink'
import Link from 'next/link'
import type { Forecast } from '@/types/pokeca'
import CardCollectionControl from '@/components/CardCollectionControl'
import CardBreakEven from '@/components/CardBreakEven'
import OripaBanner from '@/components/OripaBanner'
import KaitoriLink from '@/components/KaitoriLink'
import CountUp from '@/components/CountUp'
import WatchButton from '@/components/WatchButton'
import ForecastNote from '@/components/ForecastNote'
import { aiVerdict } from '@/lib/verdict'

// A8.net メルカリ素材ID（リンク・インプレッション計測タグ共通）
const A8_MERCARI_MAT = '4B60CK+3FU6LU+5LNQ+5YJRM'
// A8.net 楽天素材ID（楽天アフィリのhgcディープリンクにカード別検索を差し込む）
const A8_RAKUTEN_MAT = '4B60CK+20MWKY+2HOM+6C1VM'
const A8_RAKUTEN_HGC = '0ea62065.34400275.0ea62066.204f04c0'
const A8_RAKUTEN_AID = 'a26062027360_4B60CK_20MWKY_2HOM_6C1VM'
// 楽天市場のカード別検索ページに着地するA8計測リンクを生成
function buildRakutenA8Url(rakutenSearchUrl: string): string {
  const afl =
    `http://hb.afl.rakuten.co.jp/hgc/${A8_RAKUTEN_HGC}/${A8_RAKUTEN_AID}` +
    `?pc=${encodeURIComponent(rakutenSearchUrl)}&m=${encodeURIComponent(rakutenSearchUrl)}`
  return `https://rpx.a8.net/svt/ejp?a8mat=${A8_RAKUTEN_MAT}&rakuten=y&a8ejpredirect=${encodeURIComponent(afl)}`
}

export function CardDetailHeader({ name, rarity, artwork, related, metadata, forecast, accuracyHref, children }: {
  name: string
  rarity: string
  artwork: React.ReactNode
  related?: React.ReactNode
  metadata: React.ReactNode
  forecast: Forecast | null
  accuracyHref: string
  children: React.ReactNode
}) {
  const signal = forecast ? aiVerdict(forecast.overall) : { color: 'var(--ink-faint)', dot: '', label: '予想を準備中' }
  const formatForecastRange = (low: number | null, high: number | null) =>
    low == null || high == null ? '—' : `¥${low.toLocaleString()}〜${high.toLocaleString()}`
  return (
    <div
      className="card-detail-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: '210px 1fr',
        gap: '30px',
        alignItems: 'start',
        marginBottom: '24px',
      }}
    >
      {/* カード枠 */}
      <div className="card-detail-col-card">
        <div className="card-detail-figure">
        {artwork}
        <div style={{ marginTop: '12px', textAlign: 'center' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '5px 16px',
              borderRadius: '20px',
              background: `color-mix(in srgb, ${signal.color} 15%, transparent)`,
              color: signal.color,
              fontFamily: 'var(--mono)',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.06em',
            }}
          >
            {signal.dot} {signal.label}
          </span>
        </div>
        </div>
        {related}
      </div>

      {/* バーディクト */}
      <div style={{ paddingTop: '4px' }}>
        <div
          style={{
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            letterSpacing: '0.18em',
            color: 'var(--ink-faint)',
            marginBottom: '6px',
          }}
        >
          FORECAST · 今後 6ヶ月
        </div>
        <h1
          style={{
            fontFamily: 'var(--mincho)',
            fontSize: '26px',
            fontWeight: 800,
            letterSpacing: '0.02em',
            marginBottom: '12px',
            lineHeight: 1.3,
          }}
        >
          {name}
          <span className="rare-badge">{rarity}</span>
        </h1>
        <div
          style={{
            fontFamily: 'var(--mono)',
            fontSize: '12px',
            color: 'var(--ink-faint)',
            marginBottom: '20px',
            letterSpacing: '0.03em',
          }}
        >
          {metadata}
        </div>

        {/* AI評価ヒーロー */}
        <div
          style={{
            border: '1px solid var(--hair)',
            borderLeft: `3px solid ${signal.color}`,
            borderRadius: '8px',
            padding: '16px 18px',
            marginBottom: '12px',
            background: 'var(--panel)',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--mono)',
              fontSize: '11px',
              letterSpacing: '0.14em',
              color: 'var(--ink-faint)',
              marginBottom: '10px',
            }}
          >
            AI 評価
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--mincho)',
                fontSize: '32px',
                fontWeight: 800,
                color: signal.color,
                letterSpacing: '0.02em',
                lineHeight: 1,
              }}
            >
              {signal.dot}&thinsp;{signal.label}
            </div>
            <div style={{ textAlign: 'right' }}>
              {forecast && <>
                <div className="stat-label">6ヶ月以内に上昇する確率</div>
                <div className="stat-value" style={{ color: signal.color }}>{forecast.overall.up_pct}%</div>
              </>}
            </div>
          </div>
          <div
            style={{
              marginTop: '12px',
              paddingTop: '10px',
              borderTop: '1px solid var(--hair)',
            }}
          >
            <div
              style={{
                fontSize: '11px',
                color: 'var(--ink-faint)',
                marginBottom: '6px',
              }}
            >
              予想価格（本線）
            </div>
            <div
              style={{
                fontFamily: 'var(--mono)',
                fontSize: '14px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              {!forecast ? (
                <span style={{ color: 'var(--ink-faint)', fontWeight: 400, fontSize: '13px' }}>
                  このカードのAI価格予想は準備中です。
                </span>
              ) : (
                <>
                  <span style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '9px', color: 'var(--ink-faint)', fontWeight: 400 }}>現在</span>
                    <span style={{ color: 'var(--ink-dim)' }}>
                      {formatForecastRange(forecast.price_forecast.current_low, forecast.price_forecast.current_high)}
                    </span>
                  </span>
                  <span style={{ color: 'var(--ink-faint)' }}>→</span>
                  <span style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '9px', color: 'var(--ink-faint)', fontWeight: 400 }}>3ヶ月後</span>
                    <span style={{ color: signal.color }}>
                      {formatForecastRange(forecast.price_forecast.m3_low, forecast.price_forecast.m3_high)}
                    </span>
                  </span>
                  <span style={{ color: 'var(--ink-faint)' }}>→</span>
                  <span style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '9px', color: 'var(--ink-faint)', fontWeight: 400 }}>6ヶ月後</span>
                    <span style={{ color: signal.color }}>
                      {formatForecastRange(forecast.price_forecast.m6_low, forecast.price_forecast.m6_high)}
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>
          {/* 予想の当たり外れを自分で確認できる導線（信頼性の担保） */}
          <div style={{ marginTop: 'var(--sp-3)' }}>
            <Link prefetch={false} href={accuracyHref} className="pill">
              この予想はどれくらい当たっている？ →
            </Link>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}

export function CardMarketPanel({ avgSourceLabel, latestAvg, latestPsa10, latestPsa10Date, cardWeekShown, comparison, children }: {
  avgSourceLabel: string
  latestAvg?: number | null
  latestPsa10?: number | null
  latestPsa10Date?: string | null
  cardWeekShown?: number | null
  comparison?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="panel" style={{ background: 'var(--bg2)', marginBottom: 'var(--sp-4)' }}>
      <div className="eyebrow" style={{ marginBottom: 'var(--sp-2)' }}>MARKET · 市場価格</div>
      <div style={{ display: 'flex', gap: 'var(--sp-6)', flexWrap: 'wrap', alignItems: 'baseline' }}>
        <div>
          <div className="stat-label">{avgSourceLabel}</div>
          <span className="stat-value" style={{ color: 'var(--accent)' }}>
            {latestAvg != null ? <CountUp value={latestAvg} prefix="¥" /> : '—'}
          </span>
        </div>
        {latestPsa10 != null && (
          <div>
            <div className="stat-label">
              PSA 10（スニーカーダンク 平均）
              {latestPsa10Date && (
                <span>（{latestPsa10Date.slice(5).replace('-', '/')}成約まで）</span>
              )}
            </div>
            <span className="stat-value" style={{ color: '#6c8ebf' }}>
              <CountUp value={latestPsa10} prefix="¥" />
            </span>
          </div>
        )}
        {/* 出品中の件数は下の「売り板」で最安値・中央値と一緒に出す（ここでは重複させない） */}
        {/* 「市場比」という差分だけを出すと、カード自身が上がったのか下がったのかが
            読み取れない（市場が-6%でカードが-2%でも「市場比+4%」は緑になる）。
            まずカード自身の値動きを出し、市場との比較は下の文で言葉にする。 */}
        {cardWeekShown != null && (
          <div>
            <div className="stat-label">このカードの7日変化</div>
            <span
              className="stat-value"
              style={{
                fontSize: 'var(--fs-lg)',
                fontWeight: 700,
                color: cardWeekShown > 0.5 ? 'var(--up)' : cardWeekShown < -0.5 ? 'var(--down)' : 'var(--flat)',
              }}
            >
              {cardWeekShown >= 0 ? '+' : ''}{cardWeekShown.toFixed(1)}%
            </span>
          </div>
        )}
      </div>
      {comparison}
      <div className="source-note">{children}</div>
    </div>
  )
}

export function CardActions({ cardId, watchId = cardId, keyword, currentMid, latestPsa10, latestDate, latestPsa10Date, onePiece = false }: {
  cardId: string
  watchId?: string
  keyword: string
  currentMid: number
  latestPsa10?: number | null
  latestDate?: string | null
  latestPsa10Date?: string | null
  onePiece?: boolean
}) {
  return (
    <>
      <CardCollectionControl cardId={cardId} hasPsa10={latestPsa10 != null} />

      {/* ウォッチリスト。持っていないカードを追う導線なので、
          「コレクションに追加」（持っている前提）とは別に置く */}
      <div style={{ marginBottom: 'var(--sp-5)' }}>
        <WatchButton cardId={watchId} mid={Math.round(currentMid)} />
      </div>

      {/* 購入リンク */}
      {(() => {
        const q = encodeURIComponent(keyword)
        const surugayaSearch = 'https://www.suruga-ya.jp/search?' + (onePiece ? '' : 'category=501080033&') + 'search_word=' + q
        // メルカリはA8経由（a8ejpredirectでカード別検索ページに着地させつつクリック/インプレッションを計測）
        const mercariSearch = `https://jp.mercari.com/search?keyword=${q}&status=on_sale`
        const mercariUrl = `https://px.a8.net/svt/ejp?a8mat=${A8_MERCARI_MAT}&a8ejpredirect=${encodeURIComponent(mercariSearch)}`
        const rakutenUrl = buildRakutenA8Url(`https://search.rakuten.co.jp/search/mall/${q}/`)
        const shops = [
          { name: 'メルカリ', url: mercariUrl, color: 'var(--shop-mercari)', nofollow: true },
          { name: '楽天市場', url: rakutenUrl, color: 'var(--shop-rakuten)', nofollow: true },
          { name: '駿河屋', url: `https://affiliate.suruga-ya.jp/modules/af/af_jump.php?user_id=5332&goods_url=${encodeURIComponent(surugayaSearch)}`, color: 'var(--shop-surugaya)', nofollow: true },
        ]
        return (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '22px', alignItems: 'center' }}>
            {shops.map(s => {
              const ShopLink = s.name.startsWith('メルカリ') ? MercariLink : 'a'
              return (
              <ShopLink
                key={s.name}
                href={s.url}
                target="_blank"
                rel={s.nofollow ? 'sponsored nofollow noopener noreferrer' : 'noopener noreferrer'}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '4px',
                  padding: '5px 14px', borderRadius: '20px',
                  border: `1px solid ${s.color}`,
                  color: s.color, fontSize: '12px', fontFamily: 'var(--mono)',
                  letterSpacing: '0.03em',
                }}
              >
                {s.name}で探す →
              </ShopLink>
              )
            })}
            {/* A8インプレッション計測タグ（メルカリ・楽天） */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://www14.a8.net/0.gif?a8mat=${A8_MERCARI_MAT}`}
              width={1}
              height={1}
              alt=""
              style={{ position: 'absolute', width: 1, height: 1, border: 0 }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://www13.a8.net/0.gif?a8mat=${A8_RAKUTEN_MAT}`}
              width={1}
              height={1}
              alt=""
              style={{ position: 'absolute', width: 1, height: 1, border: 0 }}
            />
          </div>
        )
      })()}

      {/* 買取導線（A8 / PR）。上の「探す」＝買う側に対して売る側の受け皿 */}
      <KaitoriLink marginY={10} />

      <CardBreakEven cardId={cardId} rawPrice={currentMid > 0 ? currentMid : null} psa10Price={latestPsa10 ?? null} rawDate={latestDate ?? null} psa10Date={latestPsa10Date ?? null} />

      {/* オリパ案件バナー（A8 / PR） */}
      <OripaBanner marginY={10} />
    </>
  )
}

export function ForecastScenario({ forecast }: { forecast: Forecast }) {
  const { overall } = forecast
  return (
    <>
    {/* ── 総合シナリオ ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 'var(--sp-2)',
          flexWrap: 'wrap',
          fontSize: 'var(--fs-sm)',
          color: 'var(--ink-faint)',
          letterSpacing: '0.06em',
          marginBottom: 'var(--sp-2)',
        }}
      >
        <span>総合シナリオ（今後 6ヶ月）</span>
        <span style={{ fontSize: 'var(--fs-xs)' }}>上昇・横ばい・下落それぞれの確率</span>
      </div>
      <div
        style={{
          display: 'flex',
          height: '36px',
          borderRadius: '5px',
          overflow: 'hidden',
          border: '1px solid var(--hair)',
          marginBottom: '26px',
        }}
      >
        {[
          { pct: overall.up_pct, bg: 'var(--up)', label: `↑ ${overall.up_pct}%` },
          { pct: overall.flat_pct, bg: 'var(--flat)', label: `→ ${overall.flat_pct}%` },
          { pct: overall.down_pct, bg: 'var(--down)', label: `↓ ${overall.down_pct}%` },
        ].map(({ pct, bg, label }, i) => (
          <div
            key={label}
            // 左から伸びる。3本を少しずつ遅らせると「積み上がっていく」ように見える
            className="anim-grow"
            style={{
              animationDelay: `${i * 0.09}s`,
              width: `${pct}%`,
              background: bg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--mono)',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--bg)',
            }}
          >
            {label}
          </div>
        ))}
      </div>

      <ForecastNote text={overall.reason} generatedAt={forecast.generated_at} size={14} />
    </>
  )
}
