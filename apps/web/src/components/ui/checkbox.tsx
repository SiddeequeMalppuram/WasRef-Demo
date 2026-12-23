import * as React from 'react'
import { IonCheckbox } from '@ionic/react'

type IonicCheckboxProps = React.ComponentProps<typeof IonCheckbox>

export interface CheckboxProps extends Omit<IonicCheckboxProps, 'onIonChange'> {
  onCheckedChange?: (checked: boolean) => void
}

const Checkbox = React.forwardRef<HTMLIonCheckboxElement, CheckboxProps>(
  ({ onCheckedChange, ...props }, ref) => (
    <>
    {/* Ionic Checkbox for Shared Toggle */}
    <IonCheckbox
      ref={ref}
      onIonChange={(event) => onCheckedChange?.(event.detail.checked)}
      {...props}
    />
    </>
  ),
)
Checkbox.displayName = 'Checkbox'

export { Checkbox }
