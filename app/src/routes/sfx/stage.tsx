import type { ReactNode } from "react";
import { AudioLinesIcon, SearchIcon, XIcon } from "@/lib/icons";
import { Input } from "@/components/ui/input";
import { assetUrl } from "@/lib/asset-url";
import "./sfx.css";

export function Stage({
  tile, kicker, title, log, children, feature,
}: {
  tile: ReactNode;
  kicker: ReactNode;
  title: string;
  log?: ReactNode;
  children?: ReactNode;
  feature?: ReactNode;
}) {
  return (
    <header className="sfx-stage dark">
      <div className="sfx-art" aria-hidden="true">{tile}</div>
      <div className="sfx-headline">
        <div className="sfx-kicker label-caps">
          <AudioLinesIcon className="text-signal size-5 shrink-0" aria-hidden="true" />
          {kicker}
        </div>
        <h1>{title}</h1>
        {log && <div className="readout mt-4">{log}</div>}
        {children && <div className="sfx-actions">{children}</div>}
      </div>
      {feature}
    </header>
  );
}

export function StageImage({ src }: { src: string }) {
  return <img src={assetUrl(src)} alt="" fetchPriority="high" decoding="async" className="size-full object-cover" />;
}

export function CollectionSearch({
  query, onChange, onFocus, placeholder, label, clear,
}: {
  query: string;
  onChange: (query: string) => void;
  onFocus?: () => void;
  placeholder: string;
  label: string;
  clear: string;
}) {
  return (
    <div className="sfx-search relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 start-4 size-5 -translate-y-1/2" aria-hidden="true" />
      <Input
        type="search"
        value={query}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        placeholder={placeholder}
        aria-label={label}
        className="h-12 rounded-full px-12 text-base [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button type="button" onClick={() => onChange("")} aria-label={clear}
          className="absolute top-1/2 end-2 -translate-y-1/2 rounded-full p-2 hover:bg-muted">
          <XIcon className="size-4" />
        </button>
      )}
    </div>
  );
}
