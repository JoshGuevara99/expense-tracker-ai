import { Category } from '@/lib/types';
import { CATEGORY_TEXT_CLASSES, CATEGORY_ICONS } from '@/lib/utils';

interface Props {
  category: Category;
  showIcon?: boolean;
  size?: 'sm' | 'md';
}

export default function CategoryBadge({ category, showIcon = true, size = 'md' }: Props) {
  const classes = CATEGORY_TEXT_CLASSES[category] ?? 'text-gray-600 bg-gray-100';
  const icon = CATEGORY_ICONS[category] ?? '📦';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${classes} ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
    >
      {showIcon && <span>{icon}</span>}
      {category}
    </span>
  );
}
