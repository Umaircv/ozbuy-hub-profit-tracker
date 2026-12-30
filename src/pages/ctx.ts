import type { Insight } from "../../shared/analytics";
import type { DataResponse, Order, Period } from "../../shared/types";

export interface Focus { label: string; keys: Set<string> }
export interface View {
  data: DataResponse;
  period: Period | undefined; // undefined = all months
  previous: Period | undefined;
  orders: Order[]; // after month and range filters
  label: string;
  wholePeriod: boolean;
  list: Insight[];
  today: string;
  changed: Set<string>;
  open(o: Order): void;
  show(label: string, orders: Order[]): void;
  showInsight(i: Insight): void;
  ask(q: string | null): void;
  go(p: string): void;
}
