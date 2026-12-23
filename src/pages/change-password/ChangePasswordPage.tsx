import { useState } from 'react'
import { ChangePasswordForm } from './ChangePasswordForm'

export function ChangePasswordPage() {
  const [changed, setChanged] = useState(false)

  return (
    <section className="max-w-sm space-y-4">
      <h1 className="text-2xl font-semibold">Change your password</h1>
      <p>This logs you out everywhere except here.</p>
      <ChangePasswordForm onChanged={() => setChanged(true)} />
      <p role="status" className="text-primary">
        {changed && 'Your password was changed.'}
      </p>
    </section>
  )
}
