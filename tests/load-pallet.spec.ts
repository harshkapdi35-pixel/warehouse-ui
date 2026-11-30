import { expect, test } from '@playwright/test'

const username = process.env.EVAL_TECHNICIAN_USERNAME || 'demo_technician'
const password = process.env.EVAL_TECHNICIAN_PASSWORD || 'local-tech-pass-123'

test('technician can load a pallet onto a free storage location', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()

  // Prefer D4 if free; otherwise pick any free non-A1 cell.
  let target = 'D4'
  const d4 = page.getByTestId('cell-D4')
  await expect(d4).toBeVisible()
  const d4Status = await d4.getAttribute('data-status')
  if (d4Status !== 'free') {
    const freeCell = page.locator('[data-testid^="cell-"][data-status="free"]').first()
    await expect(freeCell).toBeVisible()
    const testId = await freeCell.getAttribute('data-testid')
    target = (testId || 'cell-D4').replace('cell-', '')
  }

  const suffix = Date.now().toString().slice(-8)
  await page.getByRole('button', { name: 'Load' }).click()
  await page.getByLabel('Pallet number').fill(`PLT-E2E-${suffix}`)
  await page.getByLabel('Barcode').fill(`BC-E2E-${suffix}`)
  await page.getByLabel('Item / product name').fill('E2E Widget')
  await page.getByLabel('Quantity').fill('3')
  await page.getByLabel('Destination storage location').click()
  await page.getByRole('option', { name: target }).click()
  await page.getByRole('button', { name: 'Submit load' }).click()

  await expect(page.getByText('Pallet loaded successfully.')).toBeVisible()
  await expect(page.getByTestId(`cell-${target}`)).toHaveAttribute('data-status', 'occupied')
})
