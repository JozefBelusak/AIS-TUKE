// pôvodne: import { PropsWithChildren } from 'react';
import type { PropsWithChildren } from 'react';

export function T(props: PropsWithChildren)  { return <table className="tbl">{props.children}</table>; }
export function TH(props: PropsWithChildren) { return <th className="th">{props.children}</th>; }
export function TR(props: PropsWithChildren) { return <tr className="tr">{props.children}</tr>; }
export function TD(props: PropsWithChildren) { return <td className="td">{props.children}</td>; }
