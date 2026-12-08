//// Neoffice — added file (no upstream equivalent): a reload asked while the list loads runs once
//// the list is back, instead of being dropped. ViewControls' reload() returns while a list is in
//// flight. A list opened by its link, or reloaded, asks for its rows before the views arrive; when
//// they arrive, the watcher's reload() met the request in flight and nothing followed: the page
//// showed the view's name over the default list, with the default columns (2026-12-08).
//// Drop when upstream queues the reload.
import { watch } from 'vue'

export function whenIdle(isLoading, run) {
  if (!isLoading.value) return run()
  const stop = watch(isLoading, (loading) => {
    if (loading) return
    stop()
    run()
  })
}
