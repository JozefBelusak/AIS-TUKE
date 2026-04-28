// pôvodne: import { PropsWithChildren } from 'react';
import type {
  TableHTMLAttributes,
  ThHTMLAttributes,
  TdHTMLAttributes,
  HTMLAttributes,
} from 'react';

const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ').trim();

export function T({ className, ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return <table className={join('table', className)} {...rest} />;
}
export function TH({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={className} {...rest} />;
}
export function TR({ className, ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={className} {...rest} />;
}
export function TD({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={className} {...rest} />;
}
