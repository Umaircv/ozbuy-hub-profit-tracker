import type { Insight } from "../../shared/analytics";
import type { DataResponse, Order, Period } from "../../shared/types";

/** The AI chat is switched off for now. Set to true to bring back every Ask AI button and Ctrl+K. */
export const ASK_AI: boolean = false;

export interface Focus { label: string; keys: Set<string> }
export interface View {
  data: DataResponse;
  period: Period | undefined; // undefined = all months
  previous: Period | undefined;
  orders: Order[]; // after month and range filters
  label: string;
  wholePeriod: boolean;
  mobile: boolean;
  list: Insight[];
  today: string;
  changed: Set<string>;
  open(o: Order): void;
  openProduct(name: string): void;
  show(label: string, orders: Order[]): void;
  showInsight(i: Insight): void;
  ask(q: string | null): void;
  go(p: string): void;
}
