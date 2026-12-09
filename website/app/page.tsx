import { Cover } from "@/components/cover";
import { ArchiveEditor } from "@/components/archive-editor";

export default function Page() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <Cover />
      <ArchiveEditor />
      <footer className="mx-auto max-w-6xl px-6 pb-16">
        <div className="hr-fade mb-6" />
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          <span>Misfit Gang · Pairo</span>
          <span>{"\\ ∵ /"}</span>
        </div>
      </footer>
    </main>
  );
}
