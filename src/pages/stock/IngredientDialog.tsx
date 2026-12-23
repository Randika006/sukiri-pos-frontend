import { AppDialog } from '@/components/common/AppDialog'
import { DialogForm } from '@/components/common/DialogForm'
import { FormField, SelectField } from '@/components/common/FormField'
import { NativeSelectOption } from '@/components/ui/native-select'
import { useCreateIngredient, useUpdateIngredient } from '@/hooks/useStock'
import { plainQuantity, unitSymbols } from '@/lib/quantity'
import type { Ingredient, Unit } from '@/types/stock'
import { ingredientSchema } from '@/validation/stock'

type IngredientDialogProps = {
  /** Left out when adding an ingredient */
  ingredient?: Ingredient
  onClose: () => void
  onSaved: (ingredient: Ingredient) => void
}

type Values = { name: string; unit: Unit; lowStockLevel: string }

export function IngredientDialog({ ingredient, onClose, onSaved }: IngredientDialogProps) {
  const createIngredient = useCreateIngredient()
  const updateIngredient = useUpdateIngredient()

  const initialValues: Values = {
    name: ingredient?.name ?? '',
    unit: ingredient?.unit ?? 'GRAM',
    lowStockLevel: ingredient ? plainQuantity(ingredient.lowStockLevel) : '',
  }

  return (
    <AppDialog
      title={ingredient ? `Edit ${ingredient.name}` : 'Add ingredient'}
      description={
        ingredient ? 'To change the quantity, use Update in the list.' : 'You record what you have now in the next step.'
      }
      onClose={onClose}
    >
      <DialogForm
        initialValues={initialValues}
        validationSchema={ingredientSchema}
        submitLabel={ingredient ? 'Save' : 'Add ingredient'}
        onCancel={onClose}
        onSubmit={async ({ name, unit, lowStockLevel }) => {
          const details = { name: name.trim(), unit, lowStockLevel: lowStockLevel.trim() }
          onSaved(
            ingredient
              ? await updateIngredient.mutateAsync({ ...ingredient, ...details })
              : await createIngredient.mutateAsync(details),
          )
        }}
      >
        {({ values }) => (
          <>
            <FormField name="name" label="Name" autoComplete="off" />
            <SelectField name="unit" label="Measured in" hint="This cannot change once stock has been recorded.">
              <NativeSelectOption value="GRAM">Grams (g)</NativeSelectOption>
              <NativeSelectOption value="MILLILITRE">Millilitres (ml)</NativeSelectOption>
              <NativeSelectOption value="PIECE">Pieces (pcs)</NativeSelectOption>
            </SelectField>
            <FormField
              name="lowStockLevel"
              label="Low stock level"
              hint="You are warned when stock is at or below this."
              suffix={unitSymbols[values.unit]}
              inputMode="decimal"
              autoComplete="off"
            />
          </>
        )}
      </DialogForm>
    </AppDialog>
  )
}
