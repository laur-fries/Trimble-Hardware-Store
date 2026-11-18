import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IBreadcrumb } from '@trimble-oss/moduswebcomponents';
import { ModusWcBreadcrumbs } from '@trimble-oss/moduswebcomponents-react';

/** Mobile-only path above the page title; the last crumb is the current page (no url). */
export default function PageBreadcrumbs({
  items,
  className,
}: {
  items: IBreadcrumb[];
  className?: string;
}) {
  const navigate = useNavigate();

  // Crumbs render as real anchors; plain clicks route in-app so cart state survives,
  // modified clicks still open a new tab.
  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const link = (e.target as HTMLElement).closest('a');
    if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = link.getAttribute('href');
    if (!href) return;
    e.preventDefault();
    navigate(href);
  };

  return (
    <div
      className={className ? `page-breadcrumbs ${className}` : 'page-breadcrumbs'}
      onClick={handleClick}
    >
      <ModusWcBreadcrumbs
        aria-label="Page path"
        size="md"
        items={[{ label: 'Home', url: '/' }, ...items]}
      />
    </div>
  );
}
