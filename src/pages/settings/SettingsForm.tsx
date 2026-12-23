import { Form, Formik, type FormikHelpers } from 'formik'
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react'
import { useBlocker } from 'react-router'
import { toast } from 'sonner'
import { toApiError } from '@/api/errors'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { FormField, SwitchField, TextareaField } from '@/components/common/FormField'
import { Button } from '@/components/ui/button'
import { useUpdateSettings } from '@/hooks/useSettings'
import { useFocusOnError } from '@/hooks/useFocusOnError'
import { showFormError } from '@/lib/form-errors'
import { formatMoney } from '@/lib/money'
import { percentOf } from '@/lib/percent'
import { plainQuantity } from '@/lib/quantity'
import type { Settings } from '@/types/settings'
import { percent } from '@/validation/decimal'
import { settingsSchema } from '@/validation/settings'

const EXAMPLE_ORDER = '5000.00'

/** Text boxes hold empty text where the server has nothing. */
type Values = { [Key in keyof Settings]: NonNullable<Settings[Key]> }

function toValues(settings: Settings): Values {
  return {
    ...settings,
    address: settings.address ?? '',
    phone: settings.phone ?? '',
    receiptFooter: settings.receiptFooter ?? '',
    tin: settings.tin ?? '',
    serviceChargeRate: plainQuantity(settings.serviceChargeRate),
    vatRate: plainQuantity(settings.vatRate),
    cashierDiscountLimit: plainQuantity(settings.cashierDiscountLimit),
    ssclRate: plainQuantity(settings.ssclRate),
    ssclLiableShare: plainQuantity(settings.ssclLiableShare),
  }
}

function toSettings(values: Values): Settings {
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, typeof value === 'string' ? value.trim() : value]),
  ) as Settings
}

type SettingsFormProps = {
  settings: Settings
  /** Loads the latest settings after someone else changed them */
  reload: () => Promise<Settings>
}

export function SettingsForm({ settings, reload }: SettingsFormProps) {
  const updateSettings = useUpdateSettings()
  const fields = useRef<HTMLFieldSetElement>(null)
  const [unconfirmed, setUnconfirmed] = useState<{ values: Values; helpers: FormikHelpers<Values> }>()

  async function save(values: Values, helpers: FormikHelpers<Values>) {
    helpers.setStatus(undefined)
    try {
      const saved = await updateSettings.mutateAsync(toSettings(values))
      helpers.resetForm({ values: toValues(saved) })
      toast.success('Settings were saved.')
    } catch (error) {
      if (toApiError(error).code !== 'STALE_DATA') {
        showFormError(error, values, helpers)
        return
      }
      try {
        helpers.resetForm({ values: toValues(await reload()) })
        toast.error('Someone else changed the settings. The latest ones are shown now, so make your change again.')
      } catch {
        // The page shows that loading failed, with a way to try again.
      }
    }
  }

  async function confirm() {
    if (unconfirmed) {
      const { values, helpers } = unconfirmed
      setUnconfirmed(undefined)
      helpers.setSubmitting(true)
      await save(values, helpers)
      helpers.setSubmitting(false)
    }
  }

  return (
    <>
      <Formik
        initialValues={toValues(settings)}
        validationSchema={settingsSchema}
        onSubmit={async (values, helpers) => {
          const pricesChangeMeaning =
            values.pricesIncludeServiceCharge !== settings.pricesIncludeServiceCharge ||
            values.pricesIncludeVat !== settings.pricesIncludeVat
          if (pricesChangeMeaning) {
            setUnconfirmed({ values, helpers })
          } else {
            await save(values, helpers)
          }
        }}
      >
        {({ values, status, dirty, isSubmitting, submitCount, errors, resetForm }) => (
          <Form noValidate className="space-y-4">
            <FocusOnError form={fields} />
            <fieldset ref={fields} disabled={isSubmitting} className="min-w-0 space-y-4">
              <Section title="Business details" description="Printed on every bill.">
                <FormField name="businessName" label="Business name" autoComplete="off" />
                <TextareaField name="address" label="Address (optional)" rows={2} />
                <FormField name="phone" label="Phone (optional)" type="tel" autoComplete="off" />
                <TextareaField
                  name="receiptFooter"
                  label="Receipt footer (optional)"
                  hint="The last lines of the bill, such as a thank-you message."
                  rows={2}
                />
              </Section>

              <Section title="Service charge" description="Added to the bill. It does not count as revenue.">
                <PercentField name="serviceChargeRate" label="Service charge rate" />
                <SwitchField name="serviceChargeOnDineIn" label="Charge it on dine-in orders" />
                <SwitchField name="serviceChargeOnTakeaway" label="Charge it on takeaway orders" />
              </Section>

              <Section title="VAT" description="Charged on the food and on the service charge. It does not count as revenue.">
                <SwitchField
                  name="vatRegistered"
                  label="The business is VAT-registered"
                  hint={
                    values.vatRegistered
                      ? 'VAT is added to bills, and VAT paid to suppliers can be claimed back.'
                      : 'No VAT is charged, and VAT paid to suppliers counts as a cost.'
                  }
                />
                <PercentField name="vatRate" label="VAT rate" />
                <FormField
                  name="tin"
                  label="TIN (optional)"
                  hint="The 9-digit Taxpayer Identification Number. Tax invoices need it."
                  inputMode="numeric"
                  autoComplete="off"
                />
              </Section>

              <Section
                title="Menu prices"
                description="Turn these on only if the prices on your menu already contain the charge."
              >
                <SwitchField name="pricesIncludeServiceCharge" label="Menu prices include service charge" />
                <SwitchField name="pricesIncludeVat" label="Menu prices include VAT" />
              </Section>

              <Section title="Discounts" description="A cashier needs an admin’s approval to go above this limit.">
                <PercentField
                  name="cashierDiscountLimit"
                  label="Cashier discount limit"
                  hint={discountExample(values.cashierDiscountLimit)}
                />
              </Section>

              <Section
                title="SSCL"
                description="The Social Security Contribution Levy. It is only estimated in reports, and never added to a bill."
              >
                <SwitchField name="ssclRegistered" label="The business is registered for SSCL" />
                <PercentField name="ssclRate" label="SSCL rate" />
                <PercentField
                  name="ssclLiableShare"
                  label="Share of turnover it is charged on"
                  hint="Ask your accountant which share applies to you."
                />
              </Section>
            </fieldset>

            <div className="sticky -bottom-4 space-y-3 border-t bg-background py-4 md:-bottom-6">
              <ErrorMessage>
                {status ??
                  (submitCount > 0 && Object.keys(errors).length > 0
                    ? 'Not saved. Correct the marked details first.'
                    : undefined)}
              </ErrorMessage>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {dirty && <p className="mr-auto text-sm text-muted-foreground">You have unsaved changes.</p>}
                <Button type="button" variant="outline" disabled={!dirty || isSubmitting} onClick={() => resetForm()}>
                  Undo changes
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : 'Save settings'}
                </Button>
              </div>
            </div>
            <LeaveWarning unsaved={dirty} />
          </Form>
        )}
      </Formik>
      {unconfirmed && (
        <ConfirmDialog
          title="Change what menu prices include?"
          description="This changes what customers pay on new orders. The prices on your menu are not adjusted, so check them afterwards."
          confirmLabel="Change and save"
          pendingLabel="Saving…"
          onConfirm={confirm}
          onClose={() => setUnconfirmed(undefined)}
        />
      )}
    </>
  )
}

function FocusOnError({ form }: { form: RefObject<HTMLElement | null> }) {
  useFocusOnError(form)
  return null
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="space-y-4 rounded-xl border bg-card p-4 md:p-6">
      <div className="space-y-1">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function PercentField({ name, label, hint }: { name: keyof Values; label: string; hint?: string }) {
  return (
    <div className="max-w-xs">
      <FormField name={name} label={label} hint={hint} suffix="%" inputMode="decimal" autoComplete="off" />
    </div>
  )
}

function discountExample(limit: string) {
  const typed = limit.trim()
  if (!typed || !percent().isValidSync(typed)) {
    return undefined
  }
  const most = formatMoney(percentOf(EXAMPLE_ORDER, typed))
  return `On a ${formatMoney(EXAMPLE_ORDER)} order, a cashier can give up to ${most}.`
}

/** Asks before unsaved changes are lost, inside the app and when the tab is closed or reloaded. */
function LeaveWarning({ unsaved }: { unsaved: boolean }) {
  const blocker = useBlocker(unsaved)

  useEffect(() => {
    if (!unsaved) {
      return
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])

  if (blocker.state !== 'blocked') {
    return null
  }
  return (
    <ConfirmDialog
      title="Leave without saving?"
      description="Your changes to the settings will be lost."
      confirmLabel="Leave"
      pendingLabel="Leaving…"
      onConfirm={async () => blocker.proceed()}
      onClose={() => blocker.reset()}
    />
  )
}
