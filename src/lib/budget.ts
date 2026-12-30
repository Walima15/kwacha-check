/** Exact figures from the Solana Foundation grant submission. Do not invent spend or results. */

export const GRANT_TOTAL_USD = 7500;
export const GRANT_MILESTONE_USD = 2500;

export interface BudgetLine {
  label: string;
  usd: number;
}

export interface Milestone {
  id: "M1" | "M2" | "M3";
  title: string;
  weeks: string;
  usd: number;
  status: "in_progress" | "not_started";
  lines: BudgetLine[];
}

export const MILESTONES: Milestone[] = [
  {
    id: "M1",
    title: "Mainnet-ready checkout",
    weeks: "weeks 1-3",
    usd: 2500,
    status: "in_progress",
    lines: [
      { label: "Development time", usd: 1900 },
      { label: "Mainnet testing float and RPC/hosting on free tiers", usd: 200 },
      { label: "Devices and data bundles for testing on low-end Android phones", usd: 400 },
    ],
  },
  {
    id: "M2",
    title: "Local languages and the open-source checkout kit",
    weeks: "weeks 4-6",
    usd: 2500,
    status: "in_progress",
    lines: [
      { label: "Development", usd: 1700 },
      { label: "Translation and review by native speakers", usd: 500 },
      { label: "Documentation and guide design", usd: 300 },
    ],
  },
  {
    id: "M3",
    title: "Lusaka merchant pilot and public learnings",
    weeks: "weeks 7-8",
    usd: 2500,
    status: "not_started",
    lines: [
      { label: "Onboarding and support time", usd: 1200 },
      { label: "Transport, printed QR stands and training materials", usd: 600 },
      { label: "Seller onboarding support (data bundles, small thank-you for pilot sellers)", usd: 500 },
      { label: "Community sessions", usd: 200 },
    ],
  },
];

export const KPI_TARGETS = [
  { label: "Sellers onboarded", target: 10 },
  { label: "Sellers still active at week 8", target: 5 },
] as const;

export const SCALE_DOWN_ORDER = ["M1", "M3", "M2"] as const;

export interface UpdateLogItem {
  date: string;
  title: string;
  detail: string;
  milestone: "M1" | "M2" | "M3" | "all";
  shippedEarly: boolean;
}

/** Public log of work already in the repo. No invented users, payments or quotes. */
export const UPDATE_LOG: UpdateLogItem[] = [
  {
    date: "2026-12-10",
    title: "Devnet checkout demo",
    detail: "POS checkout, Solana Pay QR, on-chain confirmation and a receipt shipped for the hackathon. Live default remains Devnet.",
    milestone: "M1",
    shippedEarly: true,
  },
  {
    date: "2026-12-30",
    title: "Receipts, payment history, checkout kit and CI",
    detail: "Shareable receipts, seller history, the embeddable checkout kit and GitHub Actions landed on main. These M1/M2 deliverables shipped before the grant weeks.",
    milestone: "M1",
    shippedEarly: true,
  },
  {
    date: "2026-12-30",
    title: "Draft Bemba and Nyanja UI",
    detail: "A language switcher and draft translations are in the app. Native-speaker review has not happened yet; the grant funds that review.",
    milestone: "M2",
    shippedEarly: true,
  },
  {
    date: "2026-12-30",
    title: "Mainnet payment proof",
    detail: "No real mainnet USDC payment has been recorded yet. The public default stays Devnet.",
    milestone: "M1",
    shippedEarly: false,
  },
  {
    date: "2026-12-30",
    title: "Lusaka pilot",
    detail: "The free seller pilot page is open for sign-up. No sellers have been onboarded yet, and no feedback is published.",
    milestone: "M3",
    shippedEarly: false,
  },
];

export function milestoneLineTotal(m: Milestone): number {
  return m.lines.reduce((sum, line) => sum + line.usd, 0);
}

export function grantLineTotal(): number {
  return MILESTONES.reduce((sum, m) => sum + milestoneLineTotal(m), 0);
}
