import { createContext, type ComponentType, type ReactNode } from "react";
import type { Sound } from "@/lib/api";
import type { LibraryCategory } from "@/routes/library";

// The browser shell supplies its public catalogue without shipping site assets in desktop.
export interface LibrarySourceProps {
  category?: LibraryCategory;
  total?: number;
  sounds?: Sound[];
  running: boolean;
  children: ReactNode;
}

export const LibrarySource = createContext<ComponentType<LibrarySourceProps> | null>(null);
