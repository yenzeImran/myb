"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MODEL_REGISTRY } from "@/lib/model-registry";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function OnboardingPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(
    MODEL_REGISTRY.filter((m) => m.defaultEnabled).map((m) => m.key)
  );
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  function toggle(key: string) {
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }

  async function handleSubmit() {
    setLoading(true);
    await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, models: selected }),
    });
    router.push("/dashboard");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Set up your business</h1>

      <div className="space-y-1">
        <label className="text-sm font-medium">Business name</label>
        <input
          className="w-full rounded-md border px-3 py-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Acme Ltd"
        />
      </div>

      <div>
        <p className="mb-3 text-sm font-medium">Choose the models you need</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {MODEL_REGISTRY.map((model) => {
            const Icon = model.icon;
            const active = selected.includes(model.key);
            return (
              <Card
                key={model.key}
                onClick={() => toggle(model.key)}
                className={cn("cursor-pointer transition", active && "ring-2 ring-primary")}
              >
                <CardHeader className="flex flex-row items-center gap-2 pb-2">
                  <Icon className="h-5 w-5" />
                  <CardTitle className="text-sm">{model.label}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">{model.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <Button onClick={handleSubmit} disabled={loading || !name}>
        {loading ? "Creating..." : "Create business"}
      </Button>
    </div>
  );
}