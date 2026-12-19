import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Modal } from './Modal'

describe('Modal', () => {
  it('renders nothing when closed', () => {
    render(
      <Modal open={false} onClose={() => {}} title="Hidden">
        body
      </Modal>
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders an accessible dialog with title and content', () => {
    render(
      <Modal open onClose={() => {}} title="New chat" subtitle="Pick agents">
        <p>Body content</p>
      </Modal>
    )
    const dialog = screen.getByRole('dialog', { name: 'New chat' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByText('Body content')).toBeInTheDocument()
  })

  it('closes on Escape and on backdrop click, but not on panel clicks', async () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Settings">
        <button type="button">inside</button>
      </Modal>
    )
    const dialog = screen.getByRole('dialog')
    fireEvent.mouseDown(screen.getByText('inside'))
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.mouseDown(dialog)
    expect(onClose).toHaveBeenCalledTimes(1)

    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('closes from the close button', async () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Settings">
        body
      </Modal>
    )
    await userEvent.click(screen.getByRole('button', { name: 'Close modal' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
