/**
 * The utilities of intl-tel-input: formatting, validation and placeholders.
 *
 * They are most of the weight of the library (libphonenumber), so they are a
 * separate file that is loaded only when a field needs it.
 */

import intlTelInput from 'intl-tel-input'

let request: Promise<boolean> | null = null

/** What the fields do right before the library gets the utilities. */
const beforeUse = new Set<() => void>()

/**
 * Call `callback` once, right before the library gives the loaded utilities
 * to the fields: it then formats a number that is already in an input, and
 * this is the last moment the input holds what was typed.
 *
 * @returns Forgets the callback.
 */
export function beforeUtilsAreUsed (callback: () => void): () => void {
  beforeUse.add(callback)

  return () => { beforeUse.delete(callback) }
}

/** Nothing runs between this and the library using the module it waits for. */
function announce<T> (module: T): T {
  const callbacks = [...beforeUse]

  beforeUse.clear()

  for (const callback of callbacks) {
    try {
      callback()
    } catch (error) {
      console.warn('Smart Phone Addon for Ninja Forms: a field could not prepare for the phone number utilities.', error)
    }
  }

  return module
}

/** Are the utilities loaded? Without them a number can't be formatted or validated. */
export function utilsReady (): boolean {
  return intlTelInput.utils !== undefined
}

/**
 * Load the utilities, once for the whole page. The library itself gives them
 * to every field that already exists.
 *
 * @returns Whether they are loaded. Never rejects: without the utilities the
 *   fields work as plain inputs with a list of countries.
 */
export function loadUtils (): Promise<boolean> {
  request ??= intlTelInput
    .attachUtils(() => import(/* webpackChunkName: "utils" */ 'intl-tel-input/utils').then(announce))
    .then(() => utilsReady())
    .catch((error: unknown) => {
      console.warn('Smart Phone Addon for Ninja Forms: failed to load the phone number utilities.', error)

      return false
    })

  return request
}

/** Run the callback when the page itself is loaded: the utilities must not slow it down. */
function afterPageLoad (callback: () => void): void {
  if (document.readyState === 'complete') {
    callback()
  } else {
    window.addEventListener('load', callback, { once: true })
  }
}

/**
 * Call `need` once, when the field starts to need the utilities: it comes
 * close to the visible part of the page, the visitor touches it or it gets
 * a value.
 *
 * @param input   Input of the field.
 * @param wrapper Element with the input and the list of countries.
 * @param need    What to do.
 * @returns Stops waiting.
 */
export function whenNeeded (input: HTMLElement, wrapper: HTMLElement, need: () => void): () => void {
  const controller = new AbortController()
  let observer: IntersectionObserver | null = null

  const stop = (): void => {
    controller.abort()
    observer?.disconnect()
    observer = null
  }
  const run = (): void => {
    if (!controller.signal.aborted) {
      stop()
      need()
    }
  }

  input.addEventListener('focus', run, { signal: controller.signal })
  // The browser can fill the field without the focus.
  input.addEventListener('input', run, { signal: controller.signal })
  wrapper.addEventListener('pointerdown', run, { signal: controller.signal })

  if (typeof IntersectionObserver === 'undefined') {
    afterPageLoad(run)
  } else {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        afterPageLoad(run)
      }
    }, { rootMargin: '200px' })
    observer.observe(input)
  }

  return stop
}
