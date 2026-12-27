import { useMemo, useState } from 'react';
import type { Catalog } from '@/core/catalog';
import { expandRecipe } from '@/core/recipe';
import { categoryLabel, t, useLocale } from '@/i18n';
import { SourceBlocks } from '@/shared/components/SourceBlocks';
import { homeHref, itemHref } from '@/shared/lib/hashRoute';

type Depth = 'one' | 'all';

interface Material {
  id: string;
  quantity: number;
  name: string;
  known: boolean;
}

function NotFound() {
  return (
    <div className="py-12 text-center">
      <p className="text-slate-600 dark:text-slate-300">{t('item.notFound')}</p>
      <a
        href={homeHref}
        className="mt-4 inline-block text-sky-700 hover:underline dark:text-sky-300"
      >
        {t('item.backHome')}
      </a>
    </div>
  );
}

function DepthToggle({ value, onChange }: { value: Depth; onChange: (depth: Depth) => void }) {
  const option = (depth: Depth, label: string) => (
    <button
      type="button"
      aria-pressed={value === depth}
      onClick={() => onChange(depth)}
      className={`px-3 py-1 text-sm ${
        value === depth
          ? 'bg-sky-600 text-white'
          : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div
      role="group"
      aria-label={t('recipe.depthLabel')}
      className="inline-flex overflow-hidden rounded-md border border-slate-300 dark:border-slate-700"
    >
      {option('one', t('recipe.depthOne'))}
      {option('all', t('recipe.depthAll'))}
    </div>
  );
}

function MaterialCard({ catalog, material }: { catalog: Catalog; material: Material }) {
  const item = catalog.byId.get(material.id);
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold">
          {material.known ? (
            <a href={itemHref(material.id)} className="hover:underline">
              {material.name}
            </a>
          ) : (
            material.name
          )}
          {item ? (
            <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
              {categoryLabel(item.category)}
            </span>
          ) : null}
        </h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-medium tabular-nums dark:bg-slate-800">
          {t('recipe.need', { n: material.quantity })}
        </span>
      </div>
      {material.known ? <SourceBlocks rows={catalog.sourcesOf(material.id)} /> : null}
    </li>
  );
}

/** 物品頁內容。純粹以傳入的 catalog 渲染，方便測試。 */
export function ItemView({ catalog, id }: { catalog: Catalog; id: string }) {
  const [depth, setDepth] = useState<Depth>('all');
  const locale = useLocale();
  const item = catalog.byId.get(id);
  const hasRecipe = catalog.recipes[id] !== undefined;

  const { materials, cycles } = useMemo(() => {
    if (!hasRecipe) return { materials: [] as Material[], cycles: [] as string[] };
    const found: string[] = [];
    const totals = expandRecipe(id, 1, catalog.recipes, {
      ...(depth === 'one' ? { depth: 1 } : {}),
      stopAt: catalog.isObtainable,
      onCycle: (cycleId) => found.push(cycleId),
    });
    const list: Material[] = [...totals].map(([materialId, quantity]) => ({
      id: materialId,
      quantity,
      name: catalog.byId.has(materialId)
        ? catalog.displayName(materialId, locale)
        : t('recipe.unknownItem', { id: materialId }),
      known: catalog.byId.has(materialId),
    }));
    list.sort((a, b) => a.name.localeCompare(b.name, locale === 'en' ? 'en' : 'zh-Hant'));
    return { materials: list, cycles: [...new Set(found)] };
  }, [catalog, id, depth, hasRecipe, locale]);

  if (!item) return <NotFound />;
  // 另一種語言的名稱（中文介面顯示英文原名，反之亦然）
  const primaryName = catalog.displayName(item.id, locale);
  const otherName = catalog.displayName(item.id, locale === 'en' ? 'zh-Hant' : 'en');
  const alternate = otherName !== primaryName ? otherName : undefined;

  return (
    <article>
      <a href={homeHref} className="text-sm text-sky-700 hover:underline dark:text-sky-300">
        ← {t('item.backHome')}
      </a>
      <header className="mt-3 mb-6">
        <h2 className="text-2xl font-bold tracking-tight">{primaryName}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {alternate ? `${alternate} · ` : ''}
          {categoryLabel(item.category)}
        </p>
      </header>

      {hasRecipe ? (
        <section className="mb-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">{t('recipe.title')}</h3>
            <DepthToggle value={depth} onChange={setDepth} />
          </div>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{t('recipe.depthHint')}</p>
          {cycles.length > 0 ? (
            <p role="alert" className="mb-3 text-sm text-amber-700 dark:text-amber-300">
              {t('recipe.cycleWarning', {
                names: cycles.map((c) => catalog.displayName(c, locale)).join(', '),
              })}
            </p>
          ) : null}
          <ul className="space-y-3">
            {materials.map((material) => (
              <MaterialCard key={material.id} catalog={catalog} material={material} />
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h3 className="mb-3 text-lg font-semibold">
          {hasRecipe ? t('sources.ownTitle') : t('sources.title')}
        </h3>
        <SourceBlocks rows={catalog.sourcesOf(item.id)} />
      </section>
    </article>
  );
}
