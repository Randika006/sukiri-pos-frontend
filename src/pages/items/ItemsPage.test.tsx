import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { openApp } from '@/test/openApp'
import { fakeServer, pageOf, problem, session, testIngredient, testUser } from '@/test/server'
import type { Category, Item, Recipe } from '@/types/menu'

const kottu: Category = { id: 1, name: 'Kottu', sortOrder: 0, active: true, version: 0 }
const drinks: Category = { id: 2, name: 'Drinks', sortOrder: 1, active: true, version: 0 }
const chickenKottu: Item = {
  id: 10,
  name: 'Chicken Kottu',
  categoryId: 1,
  categoryName: 'Kottu',
  price: '1200.00',
  description: null,
  available: true,
  active: true,
  hasRecipe: true,
  inStock: true,
  imageId: null,
  version: 4,
}
const emptyRecipe: Recipe = {
  itemId: 11,
  itemName: 'Egg Kottu',
  version: 0,
  price: '950.50',
  revenue: '950.50',
  lines: [],
  estimatedFoodCost: null,
  estimatedProfit: null,
  estimatedMarginPercent: null,
}

function menuServer(items: Item[] = [chickenKottu]) {
  return fakeServer({
    'POST /auth/refresh': () => session(testUser()),
    'GET /categories': () => ({ status: 200, data: [kottu, drinks] }),
    'GET /items': () => ({ status: 200, data: pageOf(items) }),
    'GET /ingredients': () => ({
      status: 200,
      data: pageOf([testIngredient(), testIngredient({ id: 2, name: 'Eggs', unit: 'PIECE' })]),
    }),
  })
}

describe('Items screen', () => {
  it('shows prices in rupees and marks items that cannot be sold', async () => {
    menuServer([{ ...chickenKottu, hasRecipe: false, available: false }])
    openApp('/items')

    const row = within(await screen.findByRole('row', { name: /Chicken Kottu/ }))
    expect(row.getByText('Rs. 1,200.00')).toBeInTheDocument()
    expect(row.getByText('No recipe')).toBeInTheDocument()
    expect(row.getByText('Sold out')).toBeInTheDocument()
  })

  it('searches by name and category from the first page', async () => {
    const { handlers } = menuServer()
    const asked: Record<string, unknown>[] = []
    handlers['GET /items'] = ({ params }) => {
      asked.push(params)
      return { status: 200, data: params.search === 'tea' ? pageOf([]) : { ...pageOf([chickenKottu]), totalPages: 2, totalElements: 21, page: params.page } }
    }
    openApp('/items')

    await userEvent.click(await screen.findByRole('button', { name: 'Next' }))
    await waitFor(() => expect(asked.at(-1)).toMatchObject({ page: 1 }))
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'Drinks')
    await userEvent.type(screen.getByLabelText('Search items'), 'tea')

    expect(await screen.findByRole('heading', { name: 'No items found' })).toBeInTheDocument()
    expect(asked.at(-1)).toEqual({ search: 'tea', categoryId: 2, includeInactive: false, page: 0 })
    expect(asked.some(({ search }) => search === 't')).toBe(false)
  })

  it('offers another try when the list cannot be loaded', async () => {
    const { handlers } = menuServer()
    const answer = handlers['GET /items']
    handlers['GET /items'] = () => problem(500, 'INTERNAL_ERROR', 'Something went wrong.')
    openApp('/items')

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    handlers['GET /items'] = answer
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Chicken Kottu')).toBeInTheDocument()
  })

  it('adds an item, then asks for its recipe', async () => {
    const { handlers } = menuServer()
    let sentItem: unknown
    handlers['POST /items'] = ({ body }) => {
      sentItem = body
      return { status: 201, data: { ...chickenKottu, id: 11, name: 'Egg Kottu' } }
    }
    handlers['GET /items/11/recipe'] = () => ({ status: 200, data: emptyRecipe })
    openApp('/items')

    await screen.findByText('Chicken Kottu')
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Add item' }))
    await userEvent.type(dialog.getByLabelText('Name'), ' Egg Kottu ')
    await userEvent.type(dialog.getByLabelText('Price'), '1,200')
    await userEvent.click(dialog.getByRole('button', { name: 'Add item' }))
    expect(await dialog.findByText('Choose a category.')).toBeInTheDocument()
    expect(dialog.getByText(/Enter an amount in rupees such as/)).toBeInTheDocument()
    expect(sentItem).toBeUndefined()

    await userEvent.selectOptions(dialog.getByLabelText('Category'), 'Kottu')
    await userEvent.clear(dialog.getByLabelText('Price'))
    await userEvent.type(dialog.getByLabelText('Price'), '950.50')
    await userEvent.click(dialog.getByRole('button', { name: 'Add item' }))

    await screen.findByRole('dialog', { name: 'Recipe of Egg Kottu' })
    expect(sentItem).toEqual({ name: 'Egg Kottu', categoryId: 1, price: '950.50', description: '' })
  })

  it('saves a recipe and shows its estimated cost', async () => {
    const { handlers } = menuServer()
    let sentRecipe: unknown
    handlers['GET /items/10/recipe'] = () => ({ status: 200, data: emptyRecipe })
    handlers['PUT /items/11/recipe'] = ({ body }) => {
      sentRecipe = body
      return {
        status: 200,
        data: { ...emptyRecipe, estimatedFoodCost: '300.00', estimatedProfit: '650.50', estimatedMarginPercent: '68.44' },
      }
    }
    openApp('/items')

    await userEvent.click(await screen.findByRole('button', { name: 'Recipe of Chicken Kottu' }))
    await userEvent.selectOptions(await screen.findByLabelText('Ingredient 1'), 'Chicken')
    await userEvent.type(screen.getByLabelText('Quantity 1'), '150')
    await userEvent.click(screen.getByRole('button', { name: 'Add ingredient' }))
    expect(
      within(screen.getByLabelText('Ingredient 2')).getByRole('option', { name: 'Chicken' }),
    ).toBeDisabled()
    await userEvent.selectOptions(screen.getByLabelText('Ingredient 2'), 'Eggs')
    await userEvent.type(screen.getByLabelText('Quantity 2'), '0')
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(await screen.findByText('Must be more than zero.')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Quantity 2'), '.5')
    await userEvent.click(screen.getByRole('button', { name: 'Save recipe' }))
    expect(await screen.findByText('Estimated food cost Rs. 300.00, margin 68.44%.')).toBeInTheDocument()
    expect(sentRecipe).toEqual({
      version: 0,
      lines: [
        { ingredientId: 1, quantity: '150' },
        { ingredientId: 2, quantity: '0.5' },
      ],
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the price without the charges it includes', async () => {
    const { handlers } = menuServer()
    handlers['GET /items/10/recipe'] = () => ({
      status: 200,
      data: {
        ...emptyRecipe,
        price: '1298.00',
        revenue: '1000.00',
        estimatedFoodCost: '400.00',
        estimatedProfit: '600.00',
        estimatedMarginPercent: '60.00',
      },
    })
    openApp('/items')

    await userEvent.click(await screen.findByRole('button', { name: 'Recipe of Chicken Kottu' }))
    const estimates = await screen.findByRole('region', { name: 'Estimates' })
    expect(estimates).toHaveTextContent('Rs. 1,298.00')
    expect(estimates).toHaveTextContent('Without them it is Rs. 1,000.00')
  })

  it('asks before removing an item, and removes it by making it inactive', async () => {
    const { handlers } = menuServer()
    let sent: unknown
    handlers['PUT /items/10'] = ({ body }) => {
      sent = body
      return { status: 200, data: { ...chickenKottu, active: false } }
    }
    openApp('/items')

    await userEvent.click(await screen.findByRole('button', { name: 'Remove Chicken Kottu' }))
    const dialog = within(screen.getByRole('alertdialog', { name: 'Remove Chicken Kottu?' }))
    expect(dialog.getByText(/Past orders and reports keep it/)).toBeInTheDocument()
    expect(sent).toBeUndefined()
    await userEvent.click(dialog.getByRole('button', { name: 'Remove' }))

    expect(await screen.findByText('Chicken Kottu was removed from the menu.')).toBeInTheDocument()
    expect(sent).toEqual({
      name: 'Chicken Kottu',
      categoryId: 1,
      price: '1200.00',
      description: null,
      available: true,
      active: false,
      version: 4,
    })
  })

  it('says so when an item cannot be marked sold out', async () => {
    const { handlers } = menuServer()
    handlers['PATCH /items/10/availability'] = () =>
      problem(409, 'CONCURRENT_UPDATE', 'Someone else is changing this. Try again.')
    openApp('/items')

    const onSale = await screen.findByRole('switch', { name: 'Chicken Kottu on sale' })
    await userEvent.click(onSale)
    expect(await screen.findByText(/Chicken Kottu was not changed. Someone else/)).toBeInTheDocument()
    expect(onSale).toBeChecked()
  })

  it('manages categories', async () => {
    const { handlers, calls } = menuServer()
    const sent: unknown[] = []
    handlers['PUT /categories/1'] = ({ body }) => {
      sent.push(body)
      return { status: 200, data: kottu }
    }
    handlers['PUT /categories/2'] = ({ body }) => {
      const change = body as Category
      sent.push(body)
      return change.active
        ? { status: 200, data: drinks }
        : problem(409, 'CATEGORY_IN_USE', 'This category still has active items.')
    }
    openApp('/items')

    await screen.findByText('Chicken Kottu')
    await userEvent.click(screen.getByRole('button', { name: 'Categories' }))
    await userEvent.click(screen.getByRole('button', { name: 'Move Drinks up' }))
    await waitFor(() => expect(sent).toHaveLength(2))
    expect(sent).toEqual([
      { name: 'Drinks', sortOrder: 0, active: true, version: 0 },
      { name: 'Kottu', sortOrder: 1, active: true, version: 0 },
    ])

    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove Drinks' })).toBeEnabled())
    await userEvent.click(screen.getByRole('button', { name: 'Remove Drinks' }))
    expect(await screen.findByText('This category still has active items.')).toBeInTheDocument()
    expect(calls).not.toContain('POST /categories')
  })
})
