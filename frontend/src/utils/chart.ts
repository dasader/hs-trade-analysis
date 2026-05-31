import type { CSSProperties } from 'react';
import { formatCurrency } from './format';

// Shared recharts tooltip box style (square corners per design system).
export const TOOLTIP_CONTENT_STYLE: CSSProperties = {
  borderRadius: '0',
  border: '1px solid var(--color-border)',
  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  fontSize: '12px',
  fontFamily: 'var(--font-mono)',
};

// recharts formatter props are loosely typed; cast at the boundary.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const currencyFormatter = ((value: any) => formatCurrency(Number(value))) as any;
