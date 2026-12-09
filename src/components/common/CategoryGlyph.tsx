import { CategoryIcon } from '@/components/ui/Icon';
import { inkOn } from '@/lib/colors';

export interface CategoryLite {
  slug: string;
  label: string;
  icon: string;
  color: string;
}

/**
 * The category's map colour as a solid sticker-style circle with its icon, the same
 * mark people see on the map. The icon is black or white, whichever reads better.
 */
export function CategoryGlyph({ category, size = 40 }: { category: CategoryLite | undefined; size?: number }) {
  const color = category?.color ?? '#7c756b';
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full shadow-[0_0_0_1.5px_#000]"
      style={{ width: size, height: size, background: color, color: inkOn(color) }}
      aria-hidden="true"
    >
      <CategoryIcon name={category?.icon ?? 'map-pin'} size={Math.round(size * 0.45)} strokeWidth={2.1} />
    </span>
  );
}

export function CategoryPill({ category }: { category: CategoryLite | undefined }) {
  if (!category) return null;
  return (
    <span className="tag text-ink" style={{ background: `color-mix(in srgb, ${category.color} 22%, white)`, boxShadow: `inset 0 0 0 1px ${category.color}` }}>
      <CategoryIcon name={category.icon} size={13} strokeWidth={2} />
      {category.label}
    </span>
  );
}

/** A small filled dot in the category colour, for keys and chips. */
export function CategoryDot({ category, size = 18 }: { category: CategoryLite | undefined; size?: number }) {
  const color = category?.color ?? '#7c756b';
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
      style={{ width: size, height: size, background: color, color: inkOn(color) }}
      aria-hidden="true"
    >
      <CategoryIcon name={category?.icon ?? 'map-pin'} size={Math.round(size * 0.58)} strokeWidth={2.4} />
    </span>
  );
}
