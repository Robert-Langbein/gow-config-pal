import { LucideIcon } from "lucide-react";

export function Card({
  title,
  description,
  children,
  actions,
  icon: Icon,
  image
}: Readonly<{
  title: string;
  description?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  icon?: LucideIcon;
  image?: string;
}>) {
  return (
    <section className="glass-panel p-6 rounded-2xl bg-card border-border shadow-sm">
      <header className="flex items-start justify-between mb-6">
        <div className="flex gap-4">
          {image ? (
            <div className="p-0.5 rounded-xl bg-secondary border border-border overflow-hidden w-11 h-11 flex-shrink-0">
               <img 
                 src={image.startsWith("http") ? image : `/api/fs/file?path=${encodeURIComponent(image)}`} 
                 alt={title} 
                 className="w-full h-full object-cover rounded-lg" 
               />
            </div>
          ) : Icon ? (
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Icon size={22} strokeWidth={1.5} />
            </div>
          ) : null}
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground/90 leading-tight">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed max-w-prose">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex gap-2">{actions}</div> : null}
      </header>
      <div className="card-body">{children}</div>
    </section>
  );
}
