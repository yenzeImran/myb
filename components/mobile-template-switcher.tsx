"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { TEMPLATES } from "@/lib/templates";
import { applyTemplate } from "@/app/settings/actions";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileTemplateSwitcher({ activeTemplateKey }: { activeTemplateKey?: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleSwitch(key: string) {
    startTransition(async () => {
      await applyTemplate(key);
      router.refresh();
    });
  }

  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[13px] font-bold text-gray-900">Business Model</h2>
        {pending && <Loader2 className="h-3 w-3 animate-spin text-gray-400" />}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {TEMPLATES.map((t) => {
          const isActive = activeTemplateKey === t.key;
          return (
            <button
              key={t.key}
              onClick={() => handleSwitch(t.key)}
              disabled={pending}
              className={cn(
                "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors border",
                isActive
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-white border-gray-200 text-gray-600",
                pending && "opacity-50"
              )}
            >
              {t.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}