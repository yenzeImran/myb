import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MODEL_BY_KEY } from "@/lib/model-registry";

export function ModelPlaceholder({ modelKey, note }: { modelKey: string; note?: string }) {
  const model = MODEL_BY_KEY[modelKey];
  if (!model) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{model.label}</h1>
        <p className="text-sm text-muted-foreground">{model.description}</p>
      </div>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Ready to build</CardTitle></CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            The <strong>{model.label}</strong> model is enabled and its schema is in place.
            The full UI is the next step — follow the pattern in <code>chart-of-accounts</code>
            {" "}or <code>journal-entries</code>.
          </p>
          {note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}
        </CardContent>
      </Card>
    </div>
  );
}