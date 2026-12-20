import { useState } from 'react';
import { orderDrops, orderVendors, splitSources } from '@/core/sources';
import type { DropSource, SourceKind } from '@/core/types';
import { t, type MessageKey } from '@/i18n';
import { formatChance, formatCost } from '@/shared/lib/format';

const COLLAPSED_ROWS = 8;

const RARITY_STYLE: Readonly<Record<string, string>> = {
  Common: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  Uncommon: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200',
  Rare: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
  Legendary: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200',
};

function Badge({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span className={`inline-block rounded px-1.5 py-0.5 text-xs font-medium ${className}`}>
      {children}
    </span>
  );
}

function kindLabel(kind: SourceKind): string {
  return t(`kind.${kind}` satisfies MessageKey);
}

/** 掉落的附註：模式・輪次・階段・遺物狀態。 */
function dropDetail(row: DropSource): string {
  return [
    row.mode,
    row.rotation ? t('sources.rotation', { rotation: row.rotation }) : undefined,
    row.stage,
    row.detail,
  ]
    .filter((part): part is string => Boolean(part))
    .join(' · ');
}

function Section({
  title,
  badge,
  note,
  rowCount,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  note?: string;
  rowCount: number;
  children: (visible: number) => React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const canCollapse = rowCount > COLLAPSED_ROWS;
  const visible = expanded || !canCollapse ? rowCount : COLLAPSED_ROWS;

  return (
    <section>
      <h4 className="mb-1 flex items-center gap-2 text-sm font-semibold">
        {badge}
        <span>
          {title}（{rowCount}）
        </span>
      </h4>
      {note ? <p className="mb-1 text-xs text-slate-500 dark:text-slate-400">{note}</p> : null}
      <div className="overflow-x-auto">{children(visible)}</div>
      {canCollapse ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-1 text-xs text-sky-700 hover:underline dark:text-sky-300"
        >
          {expanded ? t('sources.showLess') : t('sources.showAll', { n: rowCount })}
        </button>
      ) : null}
    </section>
  );
}

const th = 'px-2 py-1 text-left text-xs font-medium text-slate-500 dark:text-slate-400';
const td = 'px-2 py-1 align-top';
const rowBorder = 'border-t border-slate-200 dark:border-slate-800';

function DropTable({ rows }: { rows: DropSource[] }) {
  return (
    <Section title={t('sources.drops')} rowCount={rows.length}>
      {(visible) => (
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={th}>{t('sources.col.place')}</th>
              <th className={th}>{t('sources.col.rarity')}</th>
              <th className={`${th} text-right`}>{t('sources.col.chance')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, visible).map((row, index) => {
              const detail = dropDetail(row);
              return (
                <tr key={index} className={rowBorder}>
                  <td className={td}>
                    <span className="mr-2 text-xs text-slate-500 dark:text-slate-400">
                      {kindLabel(row.kind)}
                    </span>
                    <span>{row.place}</span>
                    {detail ? (
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                        {detail}
                      </span>
                    ) : null}
                    {row.quantity > 1 ? (
                      <span className="ml-2 text-xs font-medium">×{row.quantity}</span>
                    ) : null}
                  </td>
                  <td className={td}>
                    <Badge className={RARITY_STYLE[row.rarity] ?? RARITY_STYLE['Common'] ?? ''}>
                      {row.rarity}
                    </Badge>
                  </td>
                  <td className={`${td} text-right tabular-nums`}>
                    {formatChance(row.chance)}
                    {row.chance > 100 ? (
                      <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                        ({t('sources.chanceRaw')})
                      </span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Section>
  );
}

function VendorTable({ rows }: { rows: DropSource[] }) {
  return (
    <Section
      title={t('sources.vendors')}
      badge={<Badge className="bg-amber-500 text-white">{t('sources.vendorBadge')}</Badge>}
      note={t('sources.vendorNote')}
      rowCount={rows.length}
    >
      {(visible) => (
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={th}>{t('sources.col.vendor')}</th>
              <th className={`${th} text-right`}>{t('sources.col.cost')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, visible).map((row, index) => (
              <tr key={index} className={`${rowBorder} bg-amber-50/60 dark:bg-amber-950/20`}>
                <td className={td}>
                  <span>{row.place}</span>
                  {row.rank ? (
                    <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                      {t('sources.rank', { rank: row.rank })}
                    </span>
                  ) : null}
                  <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
                    {row.blueprint ? (
                      <Badge className="bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                        {t('sources.blueprint')}
                      </Badge>
                    ) : null}
                    {row.availability === 'rotating' ? (
                      <Badge className="bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200">
                        {t('sources.rotating')}
                      </Badge>
                    ) : null}
                  </span>
                </td>
                {/* 商人沒有機率：不顯示 chance（上游固定為 100，並非機率）。 */}
                <td className={`${td} text-right tabular-nums`}>{formatCost(row.cost ?? [])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Section>
  );
}

/** 某物品的取得方式：掉落與商人購買分成兩個獨立區塊（ADR 0002）。 */
export function SourceBlocks({ rows }: { rows: readonly DropSource[] }) {
  const { drops, vendors } = splitSources(rows);
  if (drops.length === 0 && vendors.length === 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">{t('sources.none')}</p>;
  }
  return (
    <div className="space-y-4">
      {drops.length > 0 ? <DropTable rows={orderDrops(drops)} /> : null}
      {vendors.length > 0 ? <VendorTable rows={orderVendors(vendors)} /> : null}
    </div>
  );
}
