// //// Neoffice — added file (no upstream equivalent): the cockpit goes away with the component that mounted it. It used to
// //// stay alive: the host element was read in onUnmounted, where Vue has already emptied the ref (25.12.2026).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, h } from 'vue'
import NeoCockpitBridge from '@/components/NeoCockpitBridge.vue'

afterEach(() => {
  delete window.NeoCockpit
  delete window.frappe
})

describe('the bridge to the Neoffice menu', () => {
  it('stops the cockpit it started, on the same element', async () => {
    window.frappe = { boot: { app_data: [] } }
    window.NeoCockpit = { mount: vi.fn(), unmount: vi.fn() }
    const root = document.createElement('div')
    document.body.append(root)
    const app = createApp({
      render: () =>
        h(NeoCockpitBridge, {
          surfaceApp: { name: 'crm', title: 'CRM' },
          navigate: () => {},
        }),
    })
    app.mount(root)
    await vi.waitFor(() => expect(window.NeoCockpit.mount).toHaveBeenCalled())
    const [host] = window.NeoCockpit.mount.mock.calls[0]
    expect(root.classList.contains('nc-frame-host')).toBe(true)

    app.unmount()
    expect(window.NeoCockpit.unmount).toHaveBeenCalledExactlyOnceWith(host)
    expect(root.classList.contains('nc-frame-host')).toBe(false)
    root.remove()
  })
})
