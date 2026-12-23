import type { ReactNode } from 'react'

interface AibPageHeaderProps {
  title: string
  description?: string
  children?: ReactNode
}

export function AibPageHeader({ title, description, children }: AibPageHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap">
      <div className="flex justify-center">
        <div>
          {/* text-foreground (not text-white): pages render on the light shell background,
              so a white title was invisible on every screen using AibPageHeader. */}
          <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          {description && (
            <p className="text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {children && <div>{children}</div>}
    </div>
  )
}
