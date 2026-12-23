import * as React from 'react'
import { IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle } from '@ionic/react'
import { cn } from '@/core/lib/utils'

const Card = React.forwardRef<HTMLIonCardElement, React.ComponentProps<typeof IonCard>>(
  ({ className, ...props }, ref) => (
    <>
      {/* Ionic Card for Shared Container */}
      <IonCard ref={ref} className={cn('m-0 rounded-xl border border-border bg-white text-foreground shadow-md', className)} {...props} />
    </>
  ),
)
Card.displayName = 'Card'

const CardHeader = React.forwardRef<HTMLIonCardHeaderElement, React.ComponentProps<typeof IonCardHeader>>(
  ({ className, ...props }, ref) => <IonCardHeader ref={ref} className={cn('p-6', className)} {...props} />,
)
CardHeader.displayName = 'CardHeader'

const CardTitle = React.forwardRef<HTMLIonCardTitleElement, React.ComponentProps<typeof IonCardTitle>>(
  ({ className, ...props }, ref) => <IonCardTitle ref={ref} className={cn('font-semibold leading-none tracking-tight', className)} {...props} />,
)
CardTitle.displayName = 'CardTitle'

const CardDescription = React.forwardRef<HTMLIonCardSubtitleElement, React.ComponentProps<typeof IonCardSubtitle>>(
  ({ className, ...props }, ref) => <IonCardSubtitle ref={ref} className={cn('text-sm text-muted-foreground', className)} {...props} />,
)
CardDescription.displayName = 'CardDescription'

const CardContent = React.forwardRef<HTMLIonCardContentElement, React.ComponentProps<typeof IonCardContent>>(
  ({ className, ...props }, ref) => <IonCardContent ref={ref} className={cn('p-6 pt-0', className)} {...props} />,
)
CardContent.displayName = 'CardContent'

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn('flex items-center p-6 pt-0', className)} {...props} />,
)
CardFooter.displayName = 'CardFooter'

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent }
