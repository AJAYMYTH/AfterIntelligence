import React, { useState } from 'react';

interface BillingAlertProps {
  totalCostMonth: number;
  monthlyCap: number;
}

export default function BillingAlert({ totalCostMonth, monthlyCap }: BillingAlertProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || monthlyCap <= 0) return null;

  const usagePct = (totalCostMonth / monthlyCap) * 100;

  if (usagePct >= 100) {
    return (
      <div className="w-full p-4 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs font-inter flex items-center justify-between shadow-sm mb-6 select-none animate-entry">
        <div className="flex items-center gap-2.5">
          <span className="text-sm">🚨</span>
          <span>
            <strong className="text-star font-bold">Monthly cap reached!</strong> Chat has been disabled. You've consumed 100% of your ${monthlyCap.toFixed(2)} monthly spending cap.
          </span>
          <a
            href="/dashboard/settings"
            className="underline hover:text-star transition-colors ml-2 font-semibold"
          >
            Increase Cap
          </a>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-red-600 hover:text-star font-bold p-1 hover:bg-red-100 rounded-md transition-colors cursor-pointer"
        >
          ✕
        </button>
      </div>
    );
  }

  if (usagePct >= 80) {
    return (
      <div className="w-full p-4 rounded-xl border border-amber-200 bg-amber-50 text-amber-600 text-xs font-inter flex items-center justify-between shadow-sm mb-6 select-none animate-entry">
        <div className="flex items-center gap-2.5">
          <span className="text-sm">⚠️</span>
          <span>
            <strong className="text-star font-bold">Cap warning!</strong> You have used {usagePct.toFixed(0)}% of your ${monthlyCap.toFixed(2)} monthly spending cap (~${totalCostMonth.toFixed(2)} used).
          </span>
          <a
            href="/dashboard/settings"
            className="underline hover:text-star transition-colors ml-2 font-semibold"
          >
            Adjust Cap
          </a>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-amber-600 hover:text-star font-bold p-1 hover:bg-amber-100 rounded-md transition-colors cursor-pointer"
        >
          ✕
        </button>
      </div>
    );
  }

  return null;
}
