import { AlertCircle, Check } from 'lucide-react'
import { Card, CardContent } from './Roots/AibCard.root'

interface AibCardErrorProps {
  error: string
}

export function AibCardError({ error }: AibCardErrorProps) {
  return (
    <Card className="border-destructive-bg bg-destructive-bg">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 text-destructive">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      </CardContent>
    </Card>
  )
}

interface AibCardSuccessProps {
  message?: string
}

export function AibCardSuccess({ message = 'Changes saved successfully!' }: AibCardSuccessProps) {
  return (
    <Card className="border-success-bg bg-success-bg">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 text-success">
          <Check className="h-5 w-5" />
          <span>{message}</span>
        </div>
      </CardContent>
    </Card>
  )
}
