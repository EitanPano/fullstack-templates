import { Link, useNavigate } from 'react-router'

import { LOGIN_PATH } from '@/core/config/constants'
import { SIGNUP_COPY } from '@/pages/auth/auth.copy'
import { signupSchema } from '@/pages/auth/auth.form'
import { withCopy } from '@/services/with-copy'
import { isApiError } from '@/shared/utils/is-api-error'
import { useSignupMutation } from '@/services/auth.api'
import { Button } from '@/shared/components/button/button'
import { FormActions } from '@/shared/components/form/form-actions/form-actions'
import { Form } from '@/shared/components/form/form'
import { PasswordField } from '@/shared/components/form/password-field'
import { reportFailure } from '@/shared/components/form/report-failure/report-failure'
import { TextField } from '@/shared/components/form/text-field'
import { useSchemaForm } from '@/shared/components/form/use-schema-form'
import { safeNextPath } from '@/shared/utils/next-path'

// A taken email comes back as a conflict that this form puts on the email field, so only outcomes
// without a field (the rate limit, an outage) are toasts. The confirmation never leaves the form.
export function SignupForm({ next }: { next?: string }) {
  const form = useSchemaForm({
    schema: signupSchema,
    defaultValues: { email: '', password: '', confirm: '' },
  })
  const [signup, { isLoading }] = useSignupMutation()
  const navigate = useNavigate()

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    try {
      await signup({ email, password }).unwrap()
    } catch (error) {
      reportFailure(
        form,
        isApiError(error)
          ? withCopy(error, SIGNUP_COPY, { fields: { conflict: 'email' } })
          : error,
      )
      return
    }
    await navigate(safeNextPath(next), { replace: true })
  })

  return (
    <Form form={form} onSubmit={onSubmit} className="auth-form">
      <TextField name="email" label="Email" type="email" autoComplete="email" />
      <PasswordField name="password" label="Password" autoComplete="new-password" />
      <PasswordField name="confirm" label="Confirm password" autoComplete="new-password" />
      <FormActions>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Creating account…' : 'Signup'}
        </Button>
        <Button asChild variant="link">
          <Link to={LOGIN_PATH}>Login</Link>
        </Button>
      </FormActions>
    </Form>
  )
}
