// ═══ «Günün oxusu» blokunun yer tutucusu (components/home/DailyRead.jsx) ═══
// Kiçik fayl, heç bir məlumat import etmir — HomePage-də <Suspense fallback> kimi işlənir.
// Quruluş və siniflər prerender yer tutucusu ilə EYNİDİR (scripts/seo-body.mjs → homeBody);
// ölçülər HomePage.css-dədir (.hp-dr) — blok gələndə heç nə sıçramır.
const CARDS = ['ayah', 'hadith', 'dua', 'dhikr']

export default function DailyReadSkeleton() {
  return (
    <section className="hp-dr hp-dr--skel" aria-hidden="true">
      <div className="ui-container">
        <div className="hp-dr__head"><span className="ui-skeleton hp-dr__sk-ttl" /></div>
        <div className="hp-dr__track">
          {CARDS.map((k) => <div key={k} className="hp-dr__item"><div className="ui-skeleton hp-dr__card hp-dr__card--sk" /></div>)}
        </div>
      </div>
    </section>
  )
}
