import { lazy, Suspense, useEffect, useState } from "react";
import { usePlayerStore } from "@/lib/player-store";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { LibrarySourceProps } from "@/components/library-source";

import { count } from "./telemetry";

const Catalogue = lazy(() => import("./catalogue"));

export function WebLibrary({ category, sounds, total, running, children }: LibrarySourceProps) {
  const [choice, setChoice] = useState<string>();
  useEffect(() => { if (choice) count("source", choice); }, [choice]);
  useEffect(() => {
    if (running) setChoice("created");
  }, [running]);
  useEffect(() => {
    if (choice === "created" && sounds) usePlayerStore.getState().setQueue(sounds);
  }, [choice, sounds]);
  // Decide only once, so filtering a personal library to zero never changes tabs.
  useEffect(() => {
    if (total !== undefined) setChoice(previous => previous ?? (total ? "created" : "mirli"));
  }, [total]);
  return (
    <Tabs value={choice ?? "created"} onValueChange={setChoice} className="gap-4">
      <TabsList aria-label="Library source">
        <TabsTrigger value="mirli">Mirli</TabsTrigger>
        <TabsTrigger value="created">Created</TabsTrigger>
      </TabsList>
      <TabsContent value="mirli">
        <Suspense fallback={<p role="status">Loading Mirli sounds…</p>}>
          <Catalogue key={category} category={category} />
        </Suspense>
      </TabsContent>
      <TabsContent value="created" className="grid gap-5">{children}</TabsContent>
    </Tabs>
  );
}
