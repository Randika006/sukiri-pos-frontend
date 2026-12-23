import { Form, Formik } from 'formik'
import { Navigate, useLocation } from 'react-router'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { FormField } from '@/components/common/FormField'
import { CenteredCard } from '@/components/layout/CenteredCard'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth-context'
import { showFormError } from '@/lib/form-errors'
import { loginSchema } from '@/validation/user'

export function LoginPage() {
  const { state, login } = useAuth()
  const location = useLocation()

  if (state.status === 'loggedIn') {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from ?? '/'} replace />
  }

  return (
    <CenteredCard title="Log in">
      <Formik
        initialValues={{ username: '', password: '' }}
        validationSchema={loginSchema}
        validateOnBlur={false}
        onSubmit={async (values, helpers) => {
          helpers.setStatus(undefined)
          try {
            await login(values.username.trim(), values.password)
          } catch (error) {
            await helpers.setFieldValue('password', '', false)
            showFormError(error, values, helpers)
          }
        }}
      >
        {({ isSubmitting, status }) => (
          <Form noValidate className="space-y-4">
            <FormField name="username" label="Username" autoComplete="username" autoCapitalize="none" autoFocus />
            <FormField name="password" label="Password" type="password" autoComplete="current-password" />
            <ErrorMessage>{status}</ErrorMessage>
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Logging in…' : 'Log in'}
            </Button>
          </Form>
        )}
      </Formik>
    </CenteredCard>
  )
}
