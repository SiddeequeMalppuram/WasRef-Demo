# AibIconWhatsApp

WhatsApp brand glyph as an inline SVG (`ionicons logo-whatsapp` fill path, viewBox
`0 0 512 512`). Lucide ships no brand icons, so this fills the gap for
"open this customer in WhatsApp" actions.

## Usage

```tsx
import { AibIconWhatsApp } from '@/core/AibComponents/AibIconWhatsApp'

<AibIconWhatsApp className="h-3.5 w-3.5" />
```

- Color follows `currentColor` (put `text-white` on the button, the glyph follows).
- Size follows the `className` height/width utilities, like lucide icons.
- Pair it with `whatsappHrefOf()` from `@/lib/format` — it builds the
  `https://wa.me/<international-digits>` link from a stored number (local `050…`
  lifted to `971…`, `00971…` normalized) and returns `null` when no digits remain,
  so callers hide the control instead of opening a dead chat.
- Open the link with `window.open(href, '_blank', 'noopener,noreferrer')` — the
  pattern proven on the Android WebView (same as the MapPin Google-Maps button).

## Used by

- `Work/WorkOrder/Tab/TabWorkOrderCard.tsx` — contact row, after Phone 2.
- `Com/Customer/Tab/TabCustomerDialer/TabCustomerDialer.tsx` — dialer identity
  line (same line as the customer name).
