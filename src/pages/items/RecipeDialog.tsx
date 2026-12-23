import { FieldArray, type FormikErrors } from 'formik'
import { Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { ErrorMessage } from '@/components/common/ErrorMessage'
import { FormField, SelectField } from '@/components/common/FormField'
import { IconButton } from '@/components/common/IconButton'
import { ListLoading, LoadError } from '@/components/common/ListStates'
import { Money } from '@/components/common/Money'
import { Button } from '@/components/ui/button'
import { NativeSelectOption } from '@/components/ui/native-select'
import { useRecipe, useReplaceRecipe } from '@/hooks/useMenu'
import { useIngredients } from '@/hooks/useStock'
import { formatMoney } from '@/lib/money'
import { formatPercent } from '@/lib/percent'
import { plainQuantity, unitSymbols } from '@/lib/quantity'
import type { Item, Recipe } from '@/types/menu'
import type { Ingredient } from '@/types/stock'
import { recipeSchema } from '@/validation/menu'

type RecipeDialogProps = { item: Item; onClose: () => void }

export function RecipeDialog({ item, onClose }: RecipeDialogProps) {
  const recipe = useRecipe(item.id)
  const ingredients = useIngredients()

  return (
    <AppDialog
      title={`Recipe of ${item.name}`}
      description="What one serving uses. This much is taken from stock each time the kitchen ticket prints."
      onClose={onClose}
      className="sm:max-w-xl"
    >
      {recipe.isLoadingError ? (
        <LoadError error={recipe.error} onRetry={() => recipe.refetch()} />
      ) : ingredients.isLoadingError ? (
        <LoadError error={ingredients.error} onRetry={() => ingredients.refetch()} />
      ) : recipe.data && ingredients.data ? (
        <RecipeForm recipe={recipe.data} ingredients={ingredients.data} onClose={onClose} />
      ) : (
        <ListLoading label="Loading the recipe…" rows={3} />
      )}
    </AppDialog>
  )
}

type Line = { ingredientId: string; quantity: string }
type Values = { version: number; lines: Line[] }

const emptyLine: Line = { ingredientId: '', quantity: '' }

type RecipeFormProps = { recipe: Recipe; ingredients: Ingredient[]; onClose: () => void }

function RecipeForm({ recipe, ingredients, onClose }: RecipeFormProps) {
  const replaceRecipe = useReplaceRecipe(recipe.itemId)

  const initialValues: Values = {
    version: recipe.version,
    lines: recipe.lines.length
      ? recipe.lines.map((line) => ({
          ingredientId: String(line.ingredientId),
          quantity: plainQuantity(line.quantity),
        }))
      : [emptyLine],
  }

  if (!ingredients.some(({ active }) => active)) {
    return <p>Add your ingredients on the Stock screen first. Then come back to add this recipe.</p>
  }

  return (
    <DialogForm
      initialValues={initialValues}
      validationSchema={recipeSchema}
      submitLabel="Save recipe"
      onCancel={onClose}
      onSubmit={async ({ version, lines }) => {
        const saved = await replaceRecipe.mutateAsync({
          version,
          lines: lines.map((line) => ({
            ingredientId: Number(line.ingredientId),
            quantity: line.quantity.trim(),
          })),
        })
        toast.success(`The recipe of ${saved.itemName} was saved.`, {
          description:
            saved.estimatedFoodCost !== null
              ? `Estimated food cost ${formatMoney(saved.estimatedFoodCost)}, margin ${formatPercent(saved.estimatedMarginPercent)}.`
              : undefined,
        })
        onClose()
      }}
    >
      {({ values, errors, dirty }) => (
        <>
          <FieldArray name="lines">
            {({ push, remove }) => (
              <div className="space-y-3">
                <div aria-hidden="true" className="flex gap-2 text-sm font-medium max-sm:hidden">
                  <span className="flex-1">Ingredient</span>
                  <span className="w-24 sm:w-32">Quantity</span>
                  <span className="w-11" />
                </div>
                <ul className="space-y-3">
                  {values.lines.map((line, index) => {
                    const chosen = ingredients.find(({ id }) => String(id) === line.ingredientId)
                    return (
                      <li key={index} className="flex items-start gap-2 max-sm:flex-wrap">
                        <div className="min-w-0 flex-1 max-sm:basis-full">
                          <SelectField
                            name={`lines.${index}.ingredientId`}
                            label={`Ingredient ${index + 1}`}
                            hideLabel
                          >
                            <NativeSelectOption value="">Choose an ingredient</NativeSelectOption>
                            {ingredients
                              .filter((ingredient) => ingredient.active || ingredient === chosen)
                              .map(({ id, name, active }) => (
                                <NativeSelectOption
                                  key={id}
                                  value={id}
                                  disabled={values.lines.some(
                                    (other) => other !== line && other.ingredientId === String(id),
                                  )}
                                >
                                  {active ? name : `${name} (removed)`}
                                </NativeSelectOption>
                              ))}
                          </SelectField>
                        </div>
                        <div className="max-sm:flex-1 sm:w-32">
                          <FormField
                            name={`lines.${index}.quantity`}
                            label={`Quantity ${index + 1}`}
                            hideLabel
                            suffix={chosen && unitSymbols[chosen.unit]}
                            inputMode="decimal"
                            autoComplete="off"
                          />
                        </div>
                        <IconButton
                          icon={X}
                          label={`Remove ${chosen?.name ?? `ingredient ${index + 1}`}`}
                          disabled={values.lines.length === 1}
                          onClick={() => remove(index)}
                        />
                      </li>
                    )
                  })}
                </ul>
                <Button type="button" variant="outline" onClick={() => push(emptyLine)}>
                  <Plus aria-hidden="true" />
                  Add ingredient
                </Button>
              </div>
            )}
          </FieldArray>
          <ErrorMessage>{linesError(errors)}</ErrorMessage>
          <Estimates recipe={recipe} outdated={dirty} />
        </>
      )}
    </DialogForm>
  )
}

/** The server may refuse the recipe as a whole. Errors of one line are shown beside it. */
function linesError({ lines }: FormikErrors<Values>) {
  return typeof lines === 'string' ? lines : undefined
}

function Estimates({ recipe, outdated }: { recipe: Recipe; outdated: boolean }) {
  if (recipe.estimatedFoodCost === null || recipe.estimatedProfit === null) {
    return <p className="text-muted-foreground">Save the recipe to see its food cost and margin.</p>
  }
  const figures = [
    { label: 'Price', value: <Money amount={recipe.price} /> },
    { label: 'Food cost', value: <Money amount={recipe.estimatedFoodCost} /> },
    { label: 'Profit', value: <Money amount={recipe.estimatedProfit} /> },
    { label: 'Margin', value: formatPercent(recipe.estimatedMarginPercent) },
  ]
  return (
    <section aria-label="Estimates" className="space-y-2 rounded-lg bg-muted p-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {figures.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {recipe.revenue !== recipe.price && (
        <p className="text-muted-foreground">
          The price includes charges. Without them it is <Money amount={recipe.revenue} />, which profit and margin are
          based on.
        </p>
      )}
      <p className="text-muted-foreground">
        {outdated
          ? 'These figures are for the saved recipe. Save to update them.'
          : 'Estimated from the average cost of your deliveries.'}
      </p>
    </section>
  )
}
