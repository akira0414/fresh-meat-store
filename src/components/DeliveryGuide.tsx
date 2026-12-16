import { Building2, ChevronDown, CircleCheck, CircleSlash, MountainSnow, Package, Ship, Snowflake, Thermometer, Truck } from 'lucide-react';
import type { CmsContent, ShippingRegion, ShippingRule } from '../types/store';
import { formatTempLabel, formatTwd } from '../lib/formatters';

const areas = [
  { region: 'MAINLAND_NORMAL', Icon: Building2 },
  { region: 'MAINLAND_REMOTE', Icon: MountainSnow },
  { region: 'OFFSHORE_ISLAND', Icon: Ship },
] as const satisfies ReadonlyArray<{ region: ShippingRegion; Icon: typeof Ship }>;

function Rate({ rule }: { rule: ShippingRule }) {
  const TempIcon = rule.temperature === 'FROZEN' ? Snowflake : Thermometer;
  const StatusIcon = rule.enabled ? CircleCheck : CircleSlash;
  return (
    <div className="px-5 py-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h4 className="flex items-center gap-2 font-semibold">
          <TempIcon size={17} aria-hidden className="text-brand-meat" />
          {formatTempLabel(rule.temperature)}
        </h4>
        <span className={'inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ' +
          (rule.enabled ? 'bg-brand-meat-soft text-brand-meat' : 'bg-stone-100 text-stone-600')}>
          <StatusIcon size={13} aria-hidden />
          {rule.enabled ? '可配送' : '未開通'}
        </span>
      </div>
      <dl className="space-y-1.5 text-ink-muted tabular-nums">
        <div className="flex justify-between gap-2">
          <dt>基本運費</dt><dd className="text-ink">{formatTwd(rule.baseFeeTwd)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>免運門檻</dt>
          <dd className={rule.enabled ? 'font-semibold text-brand-meat' : ''}>
            {rule.freeThresholdTwd === null ? '無免運' : '滿 ' + formatTwd(rule.freeThresholdTwd)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>偏遠附加費</dt><dd>{rule.remoteSurchargeTwd > 0 ? '+' : ''}{formatTwd(rule.remoteSurchargeTwd)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs leading-5 text-ink-muted">{rule.carrierLabel}</p>
    </div>
  );
}

export function DeliveryGuide({ cms, rules }: { cms: CmsContent; rules: ShippingRule[] }) {
  return (
    <section id="delivery-info" aria-labelledby="delivery-title" className="border-t border-border-hairline bg-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="rounded-full bg-brand-meat-soft text-brand-meat p-3">
            <Truck size={26} aria-hidden />
          </span>
          <div>
            <p className="text-xs text-brand-meat mb-1">溫層獨立配送 · 示範費率待確認</p>
            <h2 id="delivery-title" className="font-display text-xl sm:text-2xl font-bold">低溫配送方式與運費規則說明</h2>
          </div>
        </div>
        <p className="text-sm leading-7 text-ink-muted">{cms.deliverySummary}</p>
        <div className="grid gap-5 lg:grid-cols-3 mt-6">
          {areas.map(({ region, Icon }) => {
            const rates = rules.filter(rule => rule.region === region);
            if (!rates.length) return null;
            return (
              <article key={region} className="overflow-hidden rounded-xl border border-brand-meat/25">
                <h3 className="flex items-center justify-center gap-2 px-3 py-3.5 bg-brand-meat text-white font-semibold">
                  <Icon size={22} strokeWidth={1.7} aria-hidden />
                  {rates[0].regionLabel}
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-1 divide-y sm:divide-y-0 sm:divide-x lg:divide-x-0 lg:divide-y divide-brand-meat/15">
                  {rates.map(rule => <Rate key={rule.id} rule={rule} />)}
                </div>
              </article>
            );
          })}
        </div>
        {!rules.length && <p className="text-sm text-ink-muted">目前沒有可用的配送費率。</p>}
        <details className="group mt-5 rounded-xl bg-brand-meat-soft text-sm">
          <summary className="flex cursor-pointer items-center gap-3 px-5 py-4 font-semibold text-brand-meat [&::-webkit-details-marker]:hidden">
            <Package size={19} className="shrink-0" aria-hidden />
            {cms.brandIntroTitle.replace('（示範文案待補）', '')}
            <ChevronDown size={17} aria-hidden className="ml-auto shrink-0 group-open:rotate-180" />
          </summary>
          <div className="px-5 pb-5 leading-7 text-ink-muted">
            <p>{cms.brandIntroBody}</p>
            <p className="mt-2 text-xs leading-5">{cms.brandStatusNote}</p>
          </div>
        </details>
      </div>
    </section>
  );
}
