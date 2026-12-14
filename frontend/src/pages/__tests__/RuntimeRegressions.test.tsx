import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { Investments } from '../Investments'
import { ImportPage } from '../ImportPage'
import { Vendors } from '../Vendors'
import { SubscriptionDetail } from '../SubscriptionDetail'
import { apiClient } from '../../services/apiClient'
import { Transactions } from '../Transactions'
import { Reports } from '../Reports'
import { Dashboard } from '../Dashboard'
import { Modal } from '../../components/ui/Modal'
import { dashboardService, reportService, subscriptionService, transactionService } from '../../services/api'
import { useAuth } from '../../context/AuthContext'

vi.mock('../../context/AuthContext', () => ({ useAuth: vi.fn() }))

beforeEach(() => { vi.clearAllMocks() })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('runtime regressions', () => {
  it('filters other assets without changing the portfolio value', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [
      { _id: 'one', investmentType: 'other', assetName: 'Gold', valuedAmount: 5, investedAmount: 4 },
      { _id: 'two', investmentType: 'stock', stockName: 'Blue River', valuedAmount: 995, investedAmount: 1000 },
    ] })
    render(<Investments />)
    const other = await screen.findByRole('button', { name: /Other.*0.5%/ })
    fireEvent.click(other)
    expect(other).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('₹1,000')).toBeInTheDocument()
    expect(screen.getByText('Gold')).toBeInTheDocument()
    expect(screen.queryByText('Blue River')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(screen.getByText('Blue River')).toBeInTheDocument()
  })

  it('shows history failure separately from a family with no uploads', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { id: 'self', familyAccountId: 'family' },
    } as ReturnType<typeof useAuth>)
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValue({ data: { batches: [] } })
    render(<MemoryRouter><ImportPage /></MemoryRouter>)
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load history')
    expect(screen.queryByText('No imports yet')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('No imports yet')).toBeInTheDocument()
  })

  it('keeps vendor validation in the open dialog', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { items: [] } })
    render(<MemoryRouter><Vendors /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: /new vendor/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toContainElement(await screen.findByRole('alert'))
    expect(dialog).toHaveTextContent('Enter a vendor name.')
  })

  it('distinguishes missing subscription history from zero payments and retries', async () => {
    vi.spyOn(subscriptionService, 'get').mockResolvedValue({
      id: 'plan', name: 'Stream Club', amount: 499.5,
    } as Awaited<ReturnType<typeof subscriptionService.get>>)
    vi.spyOn(subscriptionService, 'getTransactions')
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValue({ linked: [], suggestions: [], totalPaidPaise: 0, totalCount: 0 })
    render(<MemoryRouter initialEntries={['/subscriptions/plan']}>
      <Routes><Route path="/subscriptions/:id" element={<SubscriptionDetail />} /></Routes>
    </MemoryRouter>)
    expect(await screen.findByRole('alert')).toHaveTextContent('Payment history is unavailable')
    expect(screen.queryByText('₹0')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('₹0')).toBeInTheDocument()
    expect(screen.getByText('₹499.50/mo')).toBeInTheDocument()
  })

  it('shows a dashboard request error instead of loading forever', async () => {
    vi.mocked(useAuth).mockReturnValue({ user: { id: 'self' }, activeMemberId: 'self', isAdmin: false } as ReturnType<typeof useAuth>)
    vi.spyOn(dashboardService, 'getSummary').mockRejectedValue(new Error('Unavailable'))
    render(<Dashboard />)
    expect(await screen.findByText('Could not load dashboard.')).toBeInTheDocument()
    expect(screen.queryByText('Loading dashboard…')).not.toBeInTheDocument()
  })

  it('requests the selected family member dashboard', async () => {
    vi.mocked(useAuth).mockReturnValue({ user: { id: 'admin' }, activeMemberId: 'member', isAdmin: true } as ReturnType<typeof useAuth>)
    const load = vi.spyOn(dashboardService, 'getSummary').mockImplementation(() => new Promise(() => {}))
    render(<Dashboard />)
    await waitFor(() => expect(load).toHaveBeenCalledWith('member'))
  })

  it('validates an amount locally and keeps focus on the field', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { id: 'self', familyAccountId: 'family' }, members: [], isAdmin: false,
    } as unknown as ReturnType<typeof useAuth>)
    vi.spyOn(transactionService, 'list').mockResolvedValue({ items: [] } as never)
    const create = vi.spyOn(transactionService, 'create')
    render(<MemoryRouter><Transactions /></MemoryRouter>)
    const amount = screen.getByRole('textbox', { name: 'Amount ₹' })
    fireEvent.change(amount, { target: { value: '-250' } })
    fireEvent.click(screen.getByRole('button', { name: '+ Add' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter an amount greater than ₹0')
    expect(amount).toHaveFocus()
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects a report with missing dates before requesting a download', async () => {
    const download = vi.spyOn(reportService, 'download')
    render(<Reports />)
    fireEvent.change(screen.getByLabelText('FROM'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: /generate report/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a start date and an end date.')
    expect(download).not.toHaveBeenCalled()
  })

  it('labels the modal, traps Tab, handles Escape, and restores focus and scrolling', async () => {
    const trigger = document.createElement('button')
    document.body.append(trigger); trigger.focus()
    const close = vi.fn()
    const view = render(<Modal open title="Review payment" onClose={close}><button>Save</button></Modal>)
    const dialog = screen.getByRole('dialog', { name: 'Review payment' })
    expect(dialog.parentElement).toBe(document.body)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus())
    screen.getByRole('button', { name: 'Save' }).focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(close).toHaveBeenCalledOnce()
    view.unmount()
    expect(trigger).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
    trigger.remove()
  })
})
