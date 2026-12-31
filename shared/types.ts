export type Cell = string | number | boolean | null | undefined;
export type Grid = Cell[][];

export type Stage = "to_order" | "placed" | "transit" | "delivered" | "refunded" | "cancelled";

export interface Order {
  key: string;
  tab: string; // where the row sits in the sheet
  period: string; // the month it counts towards (Period.id), taken from its date
  row: number;
  date: string | null; // ISO yyyy-mm-dd
  title: string;
  variant: string;
  qty: number | null;
  orderId: string;
  sale: number | null;
  cost: number | null;
  profit: number;
  sheetProfit: number | null; // the sheet's own Profit cell
  roi: number | null; // 0.35 = 35%
  address: string;
  customer: string;
  ebayUser: string;
  state: string;
  supplierLink: string;
  supplierItem: string;
  supplierOrderId: string;
  status: string; // exactly as typed in the sheet
  stage: Stage;
  tracking: string;
  eta: string;
  notes: string;
}

export interface SideNote { label: string; amount: number; expense: boolean }

export interface Period {
  id: string; // "2026-12", or the tab name when a tab has no dates
  tabs: string[]; // sheet tabs holding its orders
  label: string; // "Dec 2026"
  month: string; // "2026-12"
  sideNotes: SideNote[];
}

export interface Dataset {
  title: string;
  periods: Period[]; // oldest first
  orders: Order[];
  source: "service-account" | "public-link";
}

export interface DataResponse extends Dataset {
  fetchedAt: number;
  stale: boolean;
  aiEnabled: boolean; user: string;
}
