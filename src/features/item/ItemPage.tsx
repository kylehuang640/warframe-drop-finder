import { useData } from '@/app/DataContext';
import { ItemView } from './ItemView';

export function ItemPage({ id }: { id: string }) {
  const { catalog } = useData();
  // key：換物品時重置「只看一層／全展開」等區域狀態
  return <ItemView key={id} catalog={catalog} id={id} />;
}
