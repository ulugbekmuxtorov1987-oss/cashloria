import { useI18n } from "@/lib/finly/i18n";
import { publicSeo } from "@/lib/seo";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Disclaimer } from "@/components/finly/AppShell";

import { FlaskConical } from "lucide-react";
import { compoundGrowth, emergencyFund, singleDebtPayoff } from "@/lib/finly/money-tools";

export const Route = createFileRoute("/simulators")({
  head: () => {
    const seo = publicSeo('/simulators', "Money Simulators — Budget, Compound Interest, Debt | Cashloria", "Play with real-world money scenarios: monthly budget, compound growth, debt payoff and emergency fund planning.");
    return {
      meta: [
        { title: "Money Simulators — Budget, Compound Interest, Debt | Cashloria" },
        {
          name: "description",
          content:
            "Play with real-world money scenarios: monthly budget, compound growth, debt payoff and emergency fund planning.",
        },
        { property: "og:title", content: "Money Simulators — Cashloria" },
        { property: "og:description", content: "Interactive budget, investing, debt and emergency fund simulators." },
      ...seo.meta,
      ],
      links: seo.links,
    };
  },
  component: Simulators,
});

const money = (n: number) => Number.isFinite(n) ? n.toLocaleString("en", { maximumFractionDigits: 0 }) : "—";

function Simulators() {
  const { localize } = useI18n();
  return localize((
    <AppShell>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-soft text-primary">
          <FlaskConical className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-display text-3xl font-extrabold">Simulators</h1>
          <p className="mt-1 text-muted-foreground">Change the numbers and see what happens to your money.</p>
        </div>
      </div>
      


      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <BudgetSim />
        <CompoundSim />
        <DebtSim />
        <EmergencySim />
      </div>

      <Disclaimer className="mt-8" />
    </AppShell>
  ));
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  const { localize } = useI18n();
  return localize((
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  ));
}

function Field({
  label,
  value,
  onChange,
  step = 1,
  max = 100000000,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  max?: number;
}) {
  return (
    <label className="block text-sm">
      <span className="font-semibold">{label}</span>
      <input
        type="number"
        min={0}
        max={max}
        step={step}
        value={value}
        onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(0, Math.min(max, n))); }}
        className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2"
      />
    </label>
  );
}

function Result({ children }: { children: React.ReactNode }) {
  return <div aria-live="polite" className="rounded-lg bg-primary-soft px-4 py-3 text-sm font-semibold">{children}</div>;
}

function BudgetSim() {
  const { t } = useI18n();
  const [income, setIncome] = useState(3000);
  const [needs, setNeeds] = useState(1500);
  const [wants, setWants] = useState(700);
  const left = income - needs - wants;
  return (
    <Panel title="🧾 Monthly budget">
      <Field label="Monthly income" value={income} onChange={setIncome} step={50} />
      <Field label="Needs (rent, food, bills)" value={needs} onChange={setNeeds} step={50} />
      <Field label="Wants" value={wants} onChange={setWants} step={50} />
      <Result>
        {t(`Left to save: ${money(left)} (${income > 0 ? Math.round((left / income) * 100) : 0}% of income)`)}
        {left < 0 ? t(" — you're overspending.") : ""}
      </Result>
    </Panel>
  );
}

function CompoundSim() {
  const { t } = useI18n();
  const [start, setStart] = useState(1000);
  const [monthly, setMonthly] = useState(100);
  const [rate, setRate] = useState(7);
  const [years, setYears] = useState(20);
  const { future, contributed } = compoundGrowth(start, monthly, rate, years);
  return (
    <Panel title="📈 Compound growth">
      <Field label="Starting amount" value={start} onChange={setStart} step={100} />
      <Field label="Monthly contribution" value={monthly} onChange={setMonthly} step={25} />
      <Field label="Annual return %" value={rate} onChange={setRate} step={0.5} max={100} />
      <Field label="Years" value={years} onChange={setYears} max={100} />
      <Result>{t(`After ${years} years: ${money(future)} — you put in ${money(contributed)}, projected growth added ${money(future - contributed)}.`)}</Result>
      <p className="text-xs leading-relaxed text-muted-foreground">Assumes a constant annual return, monthly compounding and end-of-month contributions. Excludes fees, taxes and inflation. Returns are not guaranteed.</p>
    </Panel>
  );
}

function DebtSim() {
  const [balance, setBalance] = useState(3000);
  const [apr, setApr] = useState(22);
  const [payment, setPayment] = useState(150);
  const res = singleDebtPayoff(balance, apr, payment);
  return (
    <Panel title="💳 Debt payoff">
      <Field label="Balance" value={balance} onChange={setBalance} step={100} />
      <Field label="APR %" value={apr} onChange={setApr} step={0.5} max={100} />
      <Field label="Monthly payment" value={payment} onChange={setPayment} step={25} />
      <Result>
        {res.kind === "never"
          ? "That payment is smaller than the monthly interest — the debt never goes away."
          : res.kind === "too-long" ? "Not paid off within 50 years. Increase the monthly payment." : `Paid off in ${res.months} months (${(res.months / 12).toFixed(1)} years), interest paid ${money(res.totalInterest)}.`}
      </Result>
      <p className="text-xs text-muted-foreground">Assumes fixed APR, monthly interest, no new spending and no fees.</p>
    </Panel>
  );
}

function EmergencySim() {
  const { t } = useI18n();
  const [expenses, setExpenses] = useState(1800);
  const [saved, setSaved] = useState(1200);
  const [monthly, setMonthly] = useState(200);
  const { target, gap, months } = emergencyFund(expenses, 3, saved, monthly);
  return (
    <Panel title="🛟 Emergency fund">
      <Field label="Monthly essential expenses" value={expenses} onChange={setExpenses} step={50} />
      <Field label="Already saved" value={saved} onChange={setSaved} step={50} />
      <Field label="Saving per month" value={monthly} onChange={setMonthly} step={25} />
      <Result>
        {t(`3-month target: ${money(target)}.`)}{" "}
        {gap === 0
          ? t("You're there — consider extending to 6 months.")
          : t(`${money(gap)} to go — about ${months ?? "∞"} months at this rate.`)}
      </Result>
    </Panel>
  );
}
