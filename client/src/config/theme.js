export const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const THEME_PRESETS = [
  { name: 'Emerald', primary: '#10b981', hover: '#059669' },
  { name: 'Indigo', primary: '#6366f1', hover: '#4f46e5' },
  { name: 'Rose', primary: '#f43f5e', hover: '#e11d48' },
  { name: 'Amber', primary: '#f59e0b', hover: '#d97706' },
  { name: 'Cyan', primary: '#06b6d4', hover: '#0891b2' },
  { name: 'Violet', primary: '#8b5cf6', hover: '#7c3aed' },
];

export function formatCurrency(amount, symbol = '₹') {
  const num = Number(amount || 0);
  return `${symbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect width='400' height='300' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='16'%3EFreshMart Item%3C/text%3E%3C/svg%3E";
