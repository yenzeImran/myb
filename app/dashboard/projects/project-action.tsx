"use client";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { completeProject } from "./actions";

export function ProjectActions({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => startTransition(async () => { await completeProject(id); })}
      disabled={pending}
      className="w-full"
    >
      {pending ? "..." : "Mark complete"}
    </Button>
  );
}