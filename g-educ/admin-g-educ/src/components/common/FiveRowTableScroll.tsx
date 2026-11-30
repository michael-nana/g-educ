import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const VISIBLE_ROWS = 5;

export function FiveRowTableScroll({
  rowCount,
  children,
  className = 'table-scroll',
}: {
  rowCount: number;
  children: ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number>();

  useLayoutEffect(() => {
    if (rowCount <= VISIBLE_ROWS) {
      setMaxHeight(undefined);
      return;
    }

    const container = containerRef.current;
    const header = container?.querySelector('thead');
    const rows = Array.from(container?.querySelectorAll('tbody tr') ?? []).slice(0, VISIBLE_ROWS);
    if (!header || rows.length !== VISIBLE_ROWS) return;

    const measure = () => {
      const headerHeight = header.getBoundingClientRect().height;
      const rowsHeight = rows.reduce((total, row) => total + row.getBoundingClientRect().height, 0);
      setMaxHeight(Math.ceil(headerHeight + rowsHeight));
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [children, rowCount]);

  return (
    <div
      ref={containerRef}
      className={`${className}${rowCount > VISIBLE_ROWS ? ' table-scroll--five-rows' : ''}`}
      style={maxHeight ? { maxHeight } : undefined}
    >
      {children}
    </div>
  );
}
