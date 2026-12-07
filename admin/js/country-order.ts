/**
 * The "Country Order" setting in the form builder: a list of countries the
 * administrator puts in order.
 *
 * The template (country-order.html.php) gives a hidden input with the value,
 * an empty list, a select with all the countries and a button that adds the
 * selected one. The value is the
 * country codes separated by commas; Ninja Forms saves it when the hidden
 * input reports a change.
 */

import { toList } from './country-rules'

/** The parts of the rendered setting. */
interface Parts {
  root: HTMLElement
  value: HTMLInputElement
  list: HTMLElement
  add: HTMLSelectElement
  confirm: HTMLButtonElement
}

/** The part of WordPress that reads a message to a screen reader. */
declare const wp: { a11y?: { speak?: (message: string, ariaLive?: 'polite' | 'assertive') => void } } | undefined

/**
 * Tell a screen reader what has changed: the list is rendered again, and
 * the focus alone does not say where the country is now.
 *
 * @param text   The text of the template, with the placeholders of sprintf().
 * @param values What to put instead of "%1$s", "%2$d" (or "%s", "%d") and so on, in their order.
 */
function announce (text: string, ...values: Array<string | number>): void {
  let next = 0
  // A translation can number the placeholders ("%1$s") or not ("%s").
  const message = text.replace(/%(?:(\d)\$)?[sd]/g, (placeholder, number: string | undefined) => {
    const index = number === undefined ? next++ : Number(number) - 1

    return String(values[index] ?? placeholder)
  })

  try {
    if (typeof wp !== 'undefined') {
      wp.a11y?.speak?.(message, 'polite')
    }
  } catch {
    // The setting works without the announcement.
  }
}

function partsOf (element: ParentNode): Parts | null {
  const root = element.querySelector<HTMLElement>('.spn-country-order')
  const value = root?.querySelector<HTMLInputElement>('input.setting')
  const list = root?.querySelector<HTMLElement>('.spn-country-order__list')
  const add = root?.querySelector<HTMLSelectElement>('.spn-country-order__add')

  const confirm = root?.querySelector<HTMLButtonElement>('.spn-country-order__confirm')

  return root && value && list && add && confirm ? { root, value, list, add, confirm } : null
}

function button (label: string, action: string, text: string, disabled: boolean): HTMLButtonElement {
  const element = document.createElement('button')

  element.type = 'button'
  element.className = `spn-country-order__button spn-country-order__button--${action}`
  element.dataset.action = action
  element.title = label
  element.setAttribute('aria-label', label)
  element.textContent = text
  element.disabled = disabled

  return element
}

/**
 * Show the countries of the setting.
 *
 * @param element  The rendered setting or an element around it.
 * @param codes    The countries, in their order.
 * @param disabled Which countries can't be added now.
 */
export function showOrder (element: ParentNode, codes: readonly string[], disabled: (code: string) => boolean): void {
  const parts = partsOf(element)

  if (!parts) {
    return
  }

  const { root, value, list, add, confirm } = parts
  const names = new Map([...add.options].map(option => [option.value, option.text]))
  const labels = root.dataset

  value.value = codes.join(',')
  list.replaceChildren(...codes.map((code, index) => {
    const item = document.createElement('li')
    const name = document.createElement('span')
    const title = names.get(code) ?? code

    item.className = 'spn-country-order__item'
    item.dataset.code = code
    name.className = 'spn-country-order__name'
    name.textContent = title
    item.append(
      name,
      button(`${labels.labelUp ?? 'Move up'}: ${title}`, 'up', '↑', index === 0),
      button(`${labels.labelDown ?? 'Move down'}: ${title}`, 'down', '↓', index === codes.length - 1),
      button(`${labels.labelRemove ?? 'Remove'}: ${title}`, 'remove', '×', false)
    )

    return item
  }))

  for (const option of add.options) {
    option.disabled = option.value !== '' && (codes.includes(option.value) || disabled(option.value))
  }

  add.value = ''
  confirm.disabled = true
}

/** Save the new order: Ninja Forms listens to the change of the hidden input. */
function save (parts: Parts, codes: readonly string[]): void {
  parts.value.value = codes.join(',')
  parts.value.dispatchEvent(new Event('change', { bubbles: true }))
}

/**
 * Make the rendered setting work: add, move and remove the countries.
 *
 * What is shown after a change is up to the caller: the change reaches it
 * through Ninja Forms, as any other change of a setting.
 */
export function bindOrder (element: ParentNode): void {
  const parts = partsOf(element)

  if (!parts || parts.root.dataset.bound) {
    return
  }

  parts.root.dataset.bound = '1'

  // Not on the change of the select: typing the name of a country or
  // pressing the arrow keys changes it on every country passed on the way.
  parts.add.addEventListener('change', () => {
    parts.confirm.disabled = parts.add.value === ''
  })

  const add = (): void => {
    const codes = toList(parts.value.value)
    const code = parts.add.value

    if (code !== '' && !codes.includes(code)) {
      const title = parts.add.selectedOptions.item(0)?.text ?? code

      save(parts, [...codes, code])
      announce(parts.root.dataset.textAdded ?? '%1$s added, position %2$d of %3$d', title, codes.length + 1, codes.length + 1)
      // The next country is added from the same place.
      parts.add.focus()
    }
  }

  parts.confirm.addEventListener('click', add)
  parts.add.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault()
      add()
    }
  })

  parts.list.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-action]') : null
    const code = target?.closest<HTMLElement>('li')?.dataset.code
    const codes = toList(parts.value.value)
    const index = code === undefined ? -1 : codes.indexOf(code)

    if (!target || index === -1) {
      return
    }

    const action = target.dataset.action
    const title = target.closest('li')?.querySelector('.spn-country-order__name')?.textContent ?? code ?? ''
    const texts = parts.root.dataset
    const other = action === 'up' ? index - 1 : index + 1

    if (action === 'remove') {
      codes.splice(index, 1)
    } else if (other >= 0 && other < codes.length) {
      [codes[index], codes[other]] = [codes[other] ?? '', codes[index] ?? '']
    } else {
      return
    }

    save(parts, codes)

    if (action === 'remove') {
      announce(texts.textRemoved ?? '%1$s removed', title)
    } else {
      announce(texts.textMoved ?? '%1$s moved to position %2$d of %3$d', title, other + 1, codes.length)
    }

    // The list is rendered again: keep the keyboard where it was. A country
    // that has reached the top or the bottom can only go back, and a removed
    // one has no buttons any more.
    const buttonOf = (name: string): HTMLButtonElement | null =>
      parts.list.querySelector<HTMLButtonElement>(`li[data-code="${CSS.escape(code ?? '')}"] button[data-action="${name}"]`)
    const next = [action ?? '', action === 'up' ? 'down' : 'up'].map(buttonOf).find(found => found && !found.disabled)

    ;(next ?? parts.add).focus()
  })
}
