"use client";

import { useState } from "react";
import { Check, Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Plan } from "../hooks/use-billing";

interface PricingCardsProps {
  plans: Plan[];
  currentPlan?: string;
  /** Omit to show plans without upgrade buttons (callers who can't change the plan). */
  onSelect?: (planId: string, interval: "monthly" | "yearly") => void;
  loading?: boolean;
}

export function PricingCards({
  plans,
  currentPlan = "free",
  onSelect,
  loading,
}: PricingCardsProps) {
  const [interval, setInterval] = useState<"monthly" | "yearly">("monthly");

  return (
    <div className="space-y-6">
      {/* Interval Toggle */}
      <div className="flex items-center justify-center">
        <div className="inline-flex rounded-lg border border-border bg-card p-1">
          <button
            onClick={() => setInterval("monthly")}
            className={cn(
              "rounded-md px-4 py-2 text-sm font-medium transition-all",
              interval === "monthly"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Monthly
          </button>
          <button
            onClick={() => setInterval("yearly")}
            className={cn(
              "rounded-md px-4 py-2 text-sm font-medium transition-all",
              interval === "yearly"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Yearly
            <span className="ml-1.5 rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold text-success">
              -20%
            </span>
          </button>
        </div>
      </div>

      {/* Cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          const isPopular = plan.id === "pro";
          const price =
            interval === "yearly" ? plan.priceYearly / 12 : plan.priceMonthly;

          return (
            <div
              key={plan.id}
              className={cn(
                "relative flex flex-col rounded-xl border p-6 transition-all",
                isPopular
                  ? "border-ring/50 bg-muted/60"
                  : "border-border bg-card",
                isCurrent && "ring-1 ring-ring/40"
              )}
            >
              {isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <div className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground shadow-sm">
                    <Sparkles className="h-3 w-3" />
                    Most Popular
                  </div>
                </div>
              )}

              <div className="mb-4">
                <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {plan.description}
                </p>
              </div>

              <div className="mb-6">
                <span className="text-4xl font-bold text-foreground">
                  ${Math.round(price)}
                </span>
                {plan.priceMonthly > 0 && (
                  <span className="text-muted-foreground">/mo</span>
                )}
                {interval === "yearly" && plan.priceYearly > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Billed ${plan.priceYearly}/year
                  </p>
                )}
                {plan.priceMonthly === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Free forever
                  </p>
                )}
              </div>

              <ul className="mb-6 flex-1 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span className="text-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              {onSelect ? (
                <button
                  onClick={() => onSelect(plan.id, interval)}
                  disabled={isCurrent || loading || plan.id === "free"}
                  className={cn(
                    "w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-all",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "disabled:pointer-events-none disabled:opacity-50",
                    isPopular
                      ? "bg-primary text-primary-foreground hover:opacity-90 shadow-sm"
                      : "border border-border bg-secondary text-foreground hover:bg-accent"
                  )}
                >
                  {loading ? (
                    <Loader2 className="mx-auto h-4 w-4 animate-spin" />
                  ) : isCurrent ? (
                    "Current Plan"
                  ) : plan.id === "free" ? (
                    "Free Forever"
                  ) : (
                    `Upgrade to ${plan.name}`
                  )}
                </button>
              ) : isCurrent ? (
                <p className="text-center text-sm font-medium text-muted-foreground">Current Plan</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
