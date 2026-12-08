//// Neoffice — added file (no upstream equivalent): a reload asked while the list loads runs
//// once the list is back (src/utils/whenIdle.js, used by ViewControls' watchers).
import { describe, it, expect, vi } from 'vitest'
import { ref, nextTick } from 'vue'
import { whenIdle } from '@/utils/whenIdle'

describe('a reload asked while the list loads', () => {
  it('runs at once when no list is in flight', () => {
    const run = vi.fn()
    whenIdle(ref(false), run)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('waits for the list in flight, then runs once', async () => {
    // A view opened by its link: the default list is in flight when the views arrive.
    const isLoading = ref(true)
    const run = vi.fn()
    whenIdle(isLoading, run)
    expect(run).not.toHaveBeenCalled()

    isLoading.value = false
    await nextTick()
    expect(run).toHaveBeenCalledTimes(1)

    // The reload's own request comes and goes: it does not ask again.
    isLoading.value = true
    await nextTick()
    isLoading.value = false
    await nextTick()
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('reads what is asked when it runs, not when it was asked', async () => {
    const isLoading = ref(true)
    const view = ref('default list')
    let seen = null
    whenIdle(isLoading, () => {
      seen = view.value
    })
    view.value = 'the view of the link'
    isLoading.value = false
    await nextTick()
    expect(seen).toBe('the view of the link')
  })
})
