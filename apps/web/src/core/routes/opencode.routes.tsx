import { Route } from 'react-router-dom'
import { OpencodeSessions } from '@/features/Opencode'

export const opencodeRoutes = (
  <>
    <Route path="dashboard/opencode-sessions" element={<OpencodeSessions />} />
  </>
)
