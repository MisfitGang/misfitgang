/**
 * The cover: the archive's collage, full bleed and grainy, with the masthead rising out
 * of its foot. It is the same opening frame the app shows, so the browser and the phone
 * start on the same picture.
 */
export function Cover() {
  return (
    <header className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/archive/cover-bg.jpg"
          alt=""
          className="h-full w-full object-cover opacity-70"
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute inset-0 opacity-[0.16] mix-blend-overlay [background-image:url(/grain.png)] [background-size:180px]" />
      </div>

      <div className="mx-auto flex min-h-[68vh] max-w-6xl flex-col justify-end px-6 pb-14 pt-24">
        <p className="animate-rise mb-3 font-mono text-[11px] uppercase tracking-[0.42em] text-muted-foreground">
          Archivo fotográfico
        </p>
        <h1
          className="animate-rise font-display text-[16vw] leading-[0.82] tracking-tighter md:text-[9rem]"
          style={{ animationDelay: "0.06s" }}
        >
          Misfit
          <br />
          Gang
        </h1>
        <p
          className="animate-rise mt-6 max-w-md text-[15px] leading-relaxed text-muted-foreground"
          style={{ animationDelay: "0.14s" }}>
          Las fotos que subas aquí aparecen en la app de todo el mundo. Nadie más puede
          añadir ni quitar.
        </p>
      </div>
    </header>
  );
}
