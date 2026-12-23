import * as React from 'react'
import { IonInput } from '@ionic/react'
import type { ComponentProps } from 'react'
import { cn } from '@/core/lib/utils'

type IonicInputProps = ComponentProps<typeof IonInput>
type InputProps = React.ComponentProps<'input'>

function toIonicValue(value: InputProps['value']): string | number | undefined {
  if (value == null) return undefined
  if (typeof value === 'string' || typeof value === 'number') return value
  return Array.from(value).join(',')
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, name, value, defaultValue, onChange, onFocus, onBlur, spellCheck = true, ...props }, ref) => {
    const ionicRef = React.useRef<HTMLIonInputElement>(null)

    React.useImperativeHandle(ref, () => {
      const inputProxy = {
        focus: () => { void ionicRef.current?.setFocus() },
        blur: () => { void ionicRef.current?.getInputElement().then((input) => input.blur()) },
        select: () => { void ionicRef.current?.getInputElement().then((input) => input.select()) },
        setSelectionRange: (start: number, end: number, direction?: 'forward' | 'backward' | 'none') => {
          void ionicRef.current?.getInputElement().then((input) => input.setSelectionRange(start, end, direction))
        },
      } as unknown as HTMLInputElement

      Object.defineProperty(inputProxy, 'value', {
        get: () => String(ionicRef.current?.value ?? ''),
        set: (next: string) => { if (ionicRef.current) ionicRef.current.value = next },
      })
      Object.defineProperty(inputProxy, 'name', {
        get: () => ionicRef.current?.name ?? name ?? '',
        set: (next: string) => { if (ionicRef.current) ionicRef.current.name = next },
      })
      return inputProxy
    }, [name])

    const inputProps = props as unknown as IonicInputProps
    const normalizedValue = toIonicValue(value)
    const normalizedDefaultValue = toIonicValue(defaultValue)
    const makeTarget = (nextValue: string | number | null | undefined) => ({
      value: nextValue == null ? '' : String(nextValue),
      name: name ?? '',
      type: type ?? 'text',
    })

    return (
      <>
      {/* Ionic Input for Shared Text Entry */}
      <IonInput
        ref={ionicRef}
        type={type as IonicInputProps['type']}
        name={name}
        value={normalizedValue}
        defaultValue={normalizedDefaultValue}
        className={cn(
          'ionic-input flex h-9 w-full rounded-md border border-border bg-white px-3 py-1 text-base shadow-sm placeholder:text-muted-foreground md:text-sm',
          className,
        )}
        onIonInput={(event) => {
          const target = makeTarget(event.detail.value)
          onChange?.({ target, currentTarget: target } as unknown as React.ChangeEvent<HTMLInputElement>)
        }}
        onIonFocus={() => {
          const target = makeTarget(ionicRef.current?.value)
          onFocus?.({ target, currentTarget: target } as unknown as React.FocusEvent<HTMLInputElement>)
        }}
        onIonBlur={() => {
          const target = makeTarget(ionicRef.current?.value)
          onBlur?.({ target, currentTarget: target } as unknown as React.FocusEvent<HTMLInputElement>)
        }}
        {...inputProps}
        spellcheck={Boolean(spellCheck)}
      />
      </>
    )
  },
)
Input.displayName = 'Input'

export { Input }
