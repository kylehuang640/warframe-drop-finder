import type { Messages } from './index';

/** English UI strings. Keys must match zh-Hant.ts (enforced by the Messages type). */
export const en: Messages = {
  'app.title': 'Warframe Material Finder',
  'app.tagline':
    'Search any weapon, Warframe or material to see what you need and where to get it.',
  'disclaimer.unofficial':
    'Unofficial fan tool. Warframe and related assets belong to Digital Extremes.',
  'disclaimer.dataSource':
    'Data: WFCD projects (warframe-drop-data, warframe-items), MIT licensed.',

  'data.loading': 'Loading data…',
  'data.error': 'Failed to load data: {message}',
  'data.retry': 'Retry',

  'locale.label': 'Language',
  'locale.zh': '中文',
  'locale.en': 'EN',

  'search.matchedAs': 'Matched: {name}',
  'search.label': 'Search items',
  'search.placeholder': 'Type a Chinese or English name, e.g. 蛻變賜力, Excalibur, Neural Sensors',
  'search.noResults': 'No items match "{query}"',
  'search.resultCount': '{n} results',
  'search.resultCountMax': 'Showing the first {n} results. Type a fuller name to narrow down.',

  'item.notFound': 'Item not found. The data may have been updated, or the link is wrong.',
  'item.backHome': 'Back to search',

  'recipe.title': 'Required materials',
  'recipe.depthLabel': 'Expansion',
  'recipe.depthOne': 'One level',
  'recipe.depthAll': 'Fully expanded',
  'recipe.depthHint':
    'Full expansion stops at materials you can obtain directly (with a drop or vendor source) instead of breaking them into crafting recipes.',
  'recipe.need': 'Need ×{n}',
  'recipe.unknownItem': 'Unknown item ({id})',
  'recipe.cycleWarning': 'Circular recipe reference; expansion stopped at: {names}',

  'sources.title': 'How to obtain',
  'sources.ownTitle': 'How to obtain this item itself',
  'sources.drops': 'Drops',
  'sources.vendors': 'Vendor purchase',
  'sources.vendorBadge': 'Vendor',
  'sources.vendorNote': 'Bought from a vendor — not a drop chance.',
  'sources.none': 'No source data for this item.',
  'sources.showAll': 'Show all {n}',
  'sources.showLess': 'Show less',
  'sources.chanceRaw': 'upstream value',
  'sources.blueprint': 'Sells the blueprint (craft required)',
  'sources.rotating': 'Rotating stock — check in game',
  'sources.rank': 'Rank: {rank}',
  'sources.rotation': 'Rotation {rotation}',
  'sources.col.place': 'Source',
  'sources.col.rarity': 'Rarity',
  'sources.col.chance': 'Chance',
  'sources.col.vendor': 'Vendor',
  'sources.col.cost': 'Cost',

  'cost.standing': 'Standing',
  'cost.ducats': 'Ducats',
  'cost.credits': 'Credits',

  'kind.mission': 'Mission',
  'kind.enemy': 'Enemy / container',
  'kind.bounty': 'Bounty',
  'kind.relic': 'Relic',
  'kind.sortie': 'Sortie',
  'kind.key': 'Key mission',
  'kind.transient': 'Objective',
  'kind.vendor': 'Vendor',

  'category.Warframes': 'Warframe',
  'category.Primary': 'Primary',
  'category.Secondary': 'Secondary',
  'category.Melee': 'Melee',
  'category.Archwing': 'Archwing',
  'category.Arch-Gun': 'Archgun',
  'category.Arch-Melee': 'Arch-melee',
  'category.Sentinels': 'Sentinel',
  'category.SentinelWeapons': 'Sentinel weapon',
  'category.Pets': 'Companion',
  'category.Railjack': 'Railjack',
  'category.Resources': 'Resource',
  'category.Misc': 'Misc',
  'category.Components': 'Component',
  'category.Gear': 'Gear',
  'category.Mods': 'Mod',
  'category.Arcanes': 'Arcane',
};
