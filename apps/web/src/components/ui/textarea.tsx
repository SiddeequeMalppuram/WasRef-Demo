import * as React from 'react'
import { IonTextarea } from '@ionic/react'
import type { ComponentProps } from 'react'
import { cn } from '@/core/lib/utils'

type IonicTextareaProps = ComponentProps<typeof IonTextarea>
type TextareaProps = React.ComponentProps<'textarea'>

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, value, defaultValue, onChange, spellCheck = true, ...props }, ref) => {
    const ionicRef = React.useRef<HTMLIonTextareaElement>(null)
    const normalizedValue = Array.isArray(value) ? value.join(',') : value == null ? undefined : String(value)
    const normalizedDefaultValue = Array.isArray(defaultValue) ? defaultValue.join(',') : defaultValue == null ? undefined : String(defaultValue)

    React.useImperativeHandle(ref, () => ({
      focus: () => { void ionicRef.current?.setFocus() },
      blur: () => { void ionicRef.current?.getInputElement().then((textarea) => textarea.blur()) },
      select: () => { void ionicRef.current?.getInputElement().then((textarea) => textarea.select()) },
      setSelectionRange: (start: number, end: number, direction?: 'forward' | 'backward' | 'none') => {
        void ionicRef.current?.getInputElement().then((textarea) => textarea.setSelectionRange(start, end, direction))
      },
      get value() { return String(ionicRef.current?.value ?? '') },
    }) as unknown as HTMLTextAreaElement)

    const textareaProps = props as unknown as IonicTextareaProps

    return (
      <>
      {/* Ionic Input for Shared Multiline Entry */}
      <IonTextarea
        ref={ionicRef}
        value={normalizedValue}
        defaultValue={normalizedDefaultValue}
        className={cn('ionic-textarea min-h-[60px] w-full rounded-md border border-input bg-white px-3 py-2 text-base shadow-sm md:text-sm', className)}
        onIonInput={(event) => {
          const target = { value: event.detail.value ?? '', name: props.name ?? '' }
          onChange?.({ target, currentTarget: target } as unknown as React.ChangeEvent<HTMLTextAreaElement>)
        }}
        {...textareaProps}
        spellcheck={Boolean(spellCheck)}
      />
      </>
    )
  },
)
Textarea.displayName = 'Textarea'

export { Textarea }
