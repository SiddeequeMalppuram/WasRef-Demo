import * as React from 'react'
import { IonButton } from '@ionic/react'
import type { ComponentProps } from 'react'
import { cn } from '@/core/lib/utils'

type IonicButtonProps = ComponentProps<typeof IonButton>

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    const ionicRef = React.useRef<HTMLIonButtonElement>(null)
    const fill = variant === 'outline' ? 'outline' : variant === 'ghost' || variant === 'link' ? 'clear' : 'solid'
    const color = variant === 'destructive' ? 'danger' : variant === 'secondary' ? 'secondary' : 'primary'
    const ionicSize = size === 'sm' ? 'small' : size === 'lg' ? 'large' : undefined
    const ionicProps = props as unknown as IonicButtonProps

    React.useImperativeHandle(ref, () => ({
      focus: () => ionicRef.current?.focus(),
      blur: () => ionicRef.current?.blur(),
      click: () => ionicRef.current?.click(),
      getBoundingClientRect: () => ionicRef.current?.getBoundingClientRect() ?? new DOMRect(),
    }) as unknown as HTMLButtonElement)

    return (
      <>
      {/* Ionic Button for Shared Action */}
      <IonButton
        ref={ionicRef}
        fill={fill}
        color={color}
        size={ionicSize}
        className={cn(size === 'icon' && 'ionic-icon-button', className)}
        {...ionicProps}
      />
      </>
    )
  },
)
Button.displayName = 'Button'

export { Button }
