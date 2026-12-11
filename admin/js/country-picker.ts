/**
 * A setting with a list of countries in the form builder ("Only Countries",
 * "Exclude Countries", "Country Order"): the chosen countries with a button
 * to remove each of them, and a search box that adds a country.
 *
 * The template (countries.html.php) gives a hidden input with the value, an
 * empty list, the search box with its list of the found countries and the
 * "Add" button. The value is the country codes separated by commas; Ninja
 * Forms saves it when the hidden input reports a change. A setting that
 * keeps the order of its countries also has the buttons to move them.
 *
 * A setting with one country ("Default Country") is the search box alone:
 * it shows the country, and a found country replaces it.
 */

import { searchCountries } from './country-search'
import type { CountryOption } from './country-search'

/** Why a country can't be added: the key of the text that says it. */
export type Reason = 'chosen' | 'unlisted' | 'excluded' | 'covered'

/** What a setting shows now. */
export interface PickerState {
  /** The chosen countries, in their order. */
  codes: readonly string[]
  /** Why a country can't be added now, or null when it can. */
  blocked: (code: string) => Reason | null
  /** The choices that stay until another one replaces them: they have no "remove" button. */
  permanent?: readonly string[]
}

/** The parts of the rendered setting. */
interface Parts {
  root: HTMLElement
  value: HTMLInputElement
  /** The chosen countries. A setting with one country has no list of them. */
  list: HTMLElement | null
  search: HTMLElement
  input: HTMLInputElement
  dropdown: HTMLElement
  options: HTMLElement
  empty: HTMLElement
  /** The "Add" button. A setting with one country has none. */
  add: HTMLButtonElement | null
}

/** A rendered setting: what it offers, what it shows and what the search has found. */
interface Picker extends PickerState {
  parts: Parts
  choices: CountryOption[]
  ordered: boolean
  /** One country, which the search box shows, and not a list of them. */
  single: boolean
  /** Something is typed in the box of a setting with one country: it is searched for. */
  typed: boolean
  /** The found choices, as the list under the search box shows them. */
  found: CountryOption[]
  /** The highlighted one of them, -1 for none. */
  active: number
  /** Tells a screen reader how many countries are found, when the typing stops. */
  timer?: ReturnType<typeof setTimeout>
}

/** The part of WordPress that reads a message to a screen reader. */
declare const wp: { a11y?: { speak?: (message: string, ariaLive?: 'polite' | 'assertive') => void } } | undefined

const pickers = new WeakMap<HTMLElement, Picker>()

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
  const root = element.querySelector<HTMLElement>('.spn-countries')
  const value = root?.querySelector<HTMLInputElement>('input.setting')
  const list = root?.querySelector<HTMLElement>('.spn-countries__list')
  const search = root?.querySelector<HTMLElement>('.spn-countries__new')
  const input = root?.querySelector<HTMLInputElement>('.spn-countries__input')
  const dropdown = root?.querySelector<HTMLElement>('.spn-countries__dropdown')
  const options = root?.querySelector<HTMLElement>('.spn-countries__options')
  const empty = root?.querySelector<HTMLElement>('.spn-countries__empty')
  const add = root?.querySelector<HTMLButtonElement>('.spn-countries__add')

  if (!root || !value || !search || !input || !dropdown || !options || !empty) {
    return null
  }

  // Only a setting with one country goes without the list and the button.
  if ((!list || !add) && !root.classList.contains('spn-countries--single')) {
    return null
  }

  return { root, value, list: list ?? null, search, input, dropdown, options, empty, add: add ?? null }
}

function span (className: string, text: string): HTMLSpanElement {
  const element = document.createElement('span')

  element.className = className
  element.textContent = text

  return element
}

function button (label: string, action: string, text: string, disabled: boolean): HTMLButtonElement {
  const element = document.createElement('button')

  element.type = 'button'
  element.className = `spn-countries__button spn-countries__button--${action}`
  element.dataset.action = action
  element.title = label
  element.setAttribute('aria-label', label)
  element.textContent = text
  element.disabled = disabled

  return element
}

/** The name of a choice, as the setting shows it. */
function titleOf (picker: Picker, code: string): string {
  return picker.choices.find(choice => choice.value === code)?.label ?? code
}

/** Why a choice can't be added now, or null. */
function reasonOf (picker: Picker, code: string): Reason | null {
  if (picker.codes.includes(code)) {
    // The one country of a setting can be chosen again: nothing changes.
    return picker.single ? null : 'chosen'
  }

  return picker.blocked(code)
}

const REASON_TEXTS: Record<Reason, [keyof DOMStringMap, string]> = {
  chosen: ['textChosen', 'Already added'],
  unlisted: ['textUnlisted', 'Not in “Only Countries”'],
  excluded: ['textExcluded', 'Already in “Exclude Countries”'],
  covered: ['textCovered', 'Already in “European countries”']
}

/** The list of the found countries is on the screen. */
function isOpen (picker: Picker): boolean {
  return !picker.parts.dropdown.hidden
}

/** The highlighted country, when it can be added. */
function activeChoice (picker: Picker): CountryOption | null {
  const choice = isOpen(picker) ? picker.found[picker.active] : undefined

  return choice && reasonOf(picker, choice.value) === null ? choice : null
}

/** Show which of the found countries is highlighted. */
function highlight (picker: Picker, index: number): void {
  const { input, dropdown, options, add } = picker.parts

  picker.active = index

  for (const [position, option] of [...options.children].entries()) {
    option.setAttribute('aria-selected', String(position === index))
  }

  const option = options.children.item(index)

  if (option instanceof HTMLElement) {
    input.setAttribute('aria-activedescendant', option.id)

    // Only the list is scrolled: scrollIntoView() would also move the
    // settings of the field and the builder around them.
    const top = option.offsetTop
    const bottom = top + option.offsetHeight

    if (top < dropdown.scrollTop) {
      dropdown.scrollTop = top
    } else if (bottom > dropdown.scrollTop + dropdown.clientHeight) {
      dropdown.scrollTop = bottom - dropdown.clientHeight
    }
  } else {
    input.removeAttribute('aria-activedescendant')
  }

  if (add) {
    add.disabled = activeChoice(picker) === null
  }
}

function close (picker: Picker): void {
  const { input, dropdown, options } = picker.parts

  clearTimeout(picker.timer)
  dropdown.hidden = true
  options.replaceChildren()
  picker.found = []
  input.setAttribute('aria-expanded', 'false')
  highlight(picker, -1)

  // The box of a setting with one country shows the country again.
  if (picker.single) {
    picker.typed = false
    input.value = picker.codes.map(code => titleOf(picker, code)).join(', ')
  }
}

/**
 * Scroll the settings of the field down when the list of the found
 * countries does not fit under the search box.
 */
function reveal (dropdown: HTMLElement): void {
  for (let parent = dropdown.parentElement; parent; parent = parent.parentElement) {
    // The drawer of the builder is scrolled by a script: its overflow is hidden.
    if (parent.scrollHeight > parent.clientHeight && (parent.id === 'nf-drawer' || /auto|scroll/.test(getComputedStyle(parent).overflowY))) {
      const hidden = dropdown.getBoundingClientRect().bottom - parent.getBoundingClientRect().bottom

      if (hidden > 0) {
        parent.scrollTop += hidden + 8
      }

      return
    }
  }
}

/**
 * Show the countries the text of the search box finds.
 *
 * @param picker The setting.
 * @param keep   The code of the country to keep highlighted. The first one that can be added by default.
 */
function open (picker: Picker, keep?: string): void {
  const { root, input, dropdown, options, empty } = picker.parts

  // The box of a setting with one country has the name of the country until
  // something is typed: every country is offered then.
  const matches = searchCountries(picker.choices, picker.single && !picker.typed ? '' : input.value)
  const addable = (choice: CountryOption): boolean => reasonOf(picker, choice.value) === null

  // What can be added comes first, the best match at the top.
  picker.found = [...matches.filter(addable), ...matches.filter(choice => !addable(choice))]
  options.replaceChildren(...picker.found.map(choice => {
    const option = document.createElement('li')
    const reason = reasonOf(picker, choice.value)

    option.id = `${input.id}-${choice.value}`
    option.className = 'spn-countries__option'
    option.dataset.code = choice.value
    option.setAttribute('role', 'option')
    option.setAttribute('aria-selected', 'false')
    option.append(span('spn-countries__name', choice.label))

    if (choice.dial) {
      option.append(span('spn-countries__dial', `+${choice.dial}`))
    }

    if (reason) {
      const [key, fallback] = REASON_TEXTS[reason]

      option.setAttribute('aria-disabled', 'true')
      option.append(span('spn-countries__reason', root.dataset[key] ?? fallback))
    }

    return option
  }))

  options.hidden = picker.found.length === 0
  empty.hidden = !options.hidden
  dropdown.hidden = false
  input.setAttribute('aria-expanded', String(!options.hidden))
  reveal(dropdown)

  // Nothing is searched for: the list starts at the country of the setting.
  if (picker.single && !picker.typed) {
    keep ??= picker.codes[0]
  }

  const kept = keep === undefined ? -1 : picker.found.findIndex(choice => choice.value === keep)

  highlight(picker, kept !== -1 ? kept : picker.found.findIndex(choice => reasonOf(picker, choice.value) === null))
}

/** Tell a screen reader what the search has found, when the typing stops. */
function announceFound (picker: Picker): void {
  clearTimeout(picker.timer)
  picker.timer = setTimeout(() => {
    // The settings of the field can be closed by now.
    if (!isOpen(picker) || !picker.parts.root.isConnected) {
      return
    }

    if (picker.found.length === 0) {
      announce(picker.parts.empty.textContent)
    } else {
      announce(picker.parts.root.dataset.textFound ?? 'Countries found: %d', picker.found.length)
    }
  }, 500)
}

/** Show the chosen countries. */
function showList (picker: Picker): void {
  const { root, value, list } = picker.parts
  const { codes } = picker
  const labels = root.dataset

  value.value = codes.join(',')

  if (!list) {
    // The typed text stays while the list of the found countries is open.
    const title = codes.map(code => titleOf(picker, code)).join(', ')

    // Not the same text again: that would drop its selection.
    if (!isOpen(picker) && picker.parts.input.value !== title) {
      picker.parts.input.value = title
    }

    return
  }

  list.replaceChildren(...codes.map((code, index) => {
    const item = document.createElement('li')
    const title = titleOf(picker, code)
    const dial = picker.choices.find(choice => choice.value === code)?.dial

    item.className = 'spn-countries__item'
    item.dataset.code = code
    item.append(span('spn-countries__name', title))

    if (dial) {
      item.append(span('spn-countries__dial', `+${dial}`))
    }

    if (picker.ordered) {
      item.append(
        button(`${labels.labelUp ?? 'Move up'}: ${title}`, 'up', '↑', index === 0),
        button(`${labels.labelDown ?? 'Move down'}: ${title}`, 'down', '↓', index === codes.length - 1)
      )
    }

    if (!picker.permanent?.includes(code)) {
      item.append(button(`${labels.labelRemove ?? 'Remove'}: ${title}`, 'remove', '×', false))
    }

    return item
  }))
}

/**
 * Show the countries of a setting.
 *
 * @param element The rendered setting or an element around it.
 * @param state   The chosen countries and which ones can't be added now.
 */
export function showPicker (element: ParentNode, state: PickerState): void {
  const root = element.querySelector<HTMLElement>('.spn-countries')
  const picker = root ? pickers.get(root) : undefined

  if (!picker) {
    return
  }

  picker.codes = state.codes
  picker.blocked = state.blocked
  picker.permanent = state.permanent
  showList(picker)

  // What can be added has changed too.
  if (isOpen(picker)) {
    open(picker, picker.found[picker.active]?.value)
  }
}

/** Save the new countries: Ninja Forms listens to the change of the hidden input. */
function save (picker: Picker, codes: readonly string[]): void {
  picker.parts.value.value = codes.join(',')
  picker.parts.value.dispatchEvent(new Event('change', { bubbles: true }))
}

/** Add the highlighted country. */
function addActive (picker: Picker): void {
  const choice = activeChoice(picker)

  if (!choice) {
    return
  }

  const { root, input } = picker.parts

  if (picker.single) {
    const changed = picker.codes[0] !== choice.value

    // The box shows the new country at once, and all of its name is
    // selected: what is typed next searches for another one.
    picker.codes = [choice.value]
    close(picker)
    input.select()

    if (changed) {
      save(picker, picker.codes)
      // The box keeps the focus, so its new text is not read by itself.
      announce('%1$s', choice.label)
    }

    return
  }

  const codes = [...picker.codes, choice.value]

  input.value = ''
  close(picker)
  save(picker, codes)

  if (picker.ordered) {
    announce(root.dataset.textAddedAt ?? '%1$s added, position %2$d of %3$d', choice.label, codes.length, codes.length)
  } else {
    announce(root.dataset.textAdded ?? '%1$s added', choice.label)
  }

  // The next country is added from the same place.
  input.focus()
}

/** Move the highlight to the next or to the previous found country. */
function step (picker: Picker, by: 1 | -1): void {
  const count = picker.found.length

  if (count > 0) {
    highlight(picker, picker.active === -1 ? (by === 1 ? 0 : count - 1) : (picker.active + by + count) % count)
  }
}

/**
 * A key is pressed in the search box.
 *
 * @returns Whether the key was for the search: the builder has its own
 *          meaning for the arrows and for Escape, which closes the settings.
 */
function onKey (picker: Picker, event: KeyboardEvent): boolean {
  // The keys of an input method (Japanese, Chinese, Korean) that is putting
  // a text together: Enter accepts it, the arrows choose among its variants.
  if (event.isComposing) {
    return false
  }

  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp':
      event.preventDefault()

      if (isOpen(picker)) {
        step(picker, event.key === 'ArrowDown' ? 1 : -1)
      } else {
        open(picker)
      }

      return true
    case 'Enter':
      event.preventDefault()
      addActive(picker)

      return true
    case 'Escape':
      // The first press closes only the list of the found countries.
      if (!isOpen(picker)) {
        return false
      }

      event.preventDefault()
      close(picker)

      if (picker.single) {
        picker.parts.input.select()
      }

      return true
    default:
      return false
  }
}

/** A button of a chosen country was pressed: move or remove the country. */
function onListClick (picker: Picker, event: MouseEvent): void {
  const { root, list, input } = picker.parts
  if (!list) {
    return
  }

  const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[data-action]') : null
  const code = target?.closest<HTMLElement>('li')?.dataset.code
  const codes = [...picker.codes]
  const index = code === undefined ? -1 : codes.indexOf(code)

  if (!target || code === undefined || index === -1) {
    return
  }

  const action = target.dataset.action
  const title = titleOf(picker, code)
  const texts = root.dataset
  const other = action === 'up' ? index - 1 : index + 1
  // The country that takes the place of a removed one.
  const neighbour = codes[index + 1] ?? codes[index - 1]

  if (action === 'remove') {
    codes.splice(index, 1)
  } else if (other >= 0 && other < codes.length) {
    [codes[index], codes[other]] = [codes[other] ?? '', codes[index] ?? '']
  } else {
    return
  }

  save(picker, codes)

  if (action === 'remove') {
    announce(texts.textRemoved ?? '%1$s removed', title)
  } else {
    announce(texts.textMoved ?? '%1$s moved to position %2$d of %3$d', title, other + 1, codes.length)
  }

  // The list is rendered again: keep the keyboard where it was. A country
  // that has reached the top or the bottom can only go back, and after a
  // removed one comes its neighbour.
  const buttonOf = (of: string | undefined, name: string): HTMLButtonElement | null =>
    of === undefined ? null : list.querySelector<HTMLButtonElement>(`li[data-code="${CSS.escape(of)}"] button[data-action="${name}"]`)
  const wanted = action === 'remove'
    ? [buttonOf(neighbour, 'remove')]
    : [buttonOf(code, action ?? ''), buttonOf(code, action === 'up' ? 'down' : 'up')]

  ;(wanted.find(found => found && !found.disabled) ?? input).focus()
}

/**
 * Make a rendered setting work: search, add, move and remove the countries.
 *
 * What is shown after a change is up to the caller: the change reaches it
 * through Ninja Forms, as any other change of a setting.
 *
 * @param element The rendered setting or an element around it.
 * @param choices What the setting offers.
 */
export function bindPicker (element: ParentNode, choices: readonly CountryOption[]): void {
  const parts = partsOf(element)

  if (!parts || pickers.has(parts.root)) {
    return
  }

  const picker: Picker = {
    parts,
    choices: [...choices],
    ordered: parts.root.classList.contains('spn-countries--ordered'),
    single: parts.root.classList.contains('spn-countries--single'),
    typed: false,
    codes: [],
    blocked: () => null,
    found: [],
    active: -1
  }

  pickers.set(parts.root, picker)

  parts.input.addEventListener('input', () => {
    picker.typed = true
    open(picker)
    announceFound(picker)
  })
  // The builder has its own meaning for these keys and listens to them on
  // the page and on every input (Escape closes the settings of the field).
  // A key that was for the search is stopped on its way to the box, until
  // it is released.
  let handled: string | null = null

  parts.search.addEventListener('keydown', event => {
    if (event.target === parts.input && onKey(picker, event)) {
      handled = event.key
      event.stopPropagation()
    }
  }, true)
  parts.search.addEventListener('keyup', event => {
    if (event.target === parts.input && event.key === handled) {
      handled = null
      event.stopPropagation()
    }
  }, true)
  // A click on the box that has the focus already.
  parts.input.addEventListener('click', () => {
    if (!isOpen(picker)) {
      open(picker)
    }

    // The name of the country is replaced by what is typed.
    if (picker.single && !picker.typed) {
      parts.input.select()
    }
  })

  if (picker.single) {
    // A click on the name that is selected already would put the cursor in
    // it instead (the browser waits for the text to be dragged), and what
    // is typed would be added to the name.
    parts.input.addEventListener('mousedown', event => {
      const { input } = parts

      if (!picker.typed && document.activeElement === input && input.value !== '' && input.selectionStart === 0 && input.selectionEnd === input.value.length) {
        event.preventDefault()
      }
    })
    // Reached with the keyboard: the same.
    parts.input.addEventListener('focus', () => {
      if (!picker.typed) {
        parts.input.select()
      }
    })
  }

  // The settings of the field are scrolled by a script of the builder, which
  // takes every turn of the wheel for itself: over the list of the found
  // countries the wheel scrolls the list, as the browser does it.
  parts.dropdown.addEventListener('wheel', event => { event.stopPropagation() })

  // The search box keeps the focus while a found country is clicked.
  parts.dropdown.addEventListener('mousedown', event => { event.preventDefault() })
  parts.options.addEventListener('click', event => {
    const code = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="option"]')?.dataset.code : undefined
    const index = picker.found.findIndex(choice => choice.value === code)

    if (index !== -1) {
      highlight(picker, index)
      addActive(picker)
    }
  })

  // Safari, and Firefox on macOS, do not move the focus to a clicked button:
  // the box would lose it to nothing and the list would be closed before
  // the click.
  parts.add?.addEventListener('mousedown', event => { event.preventDefault() })
  parts.add?.addEventListener('click', () => { addActive(picker) })

  // The list stays while the focus goes from the box to the "Add" button.
  parts.search.addEventListener('focusout', event => {
    if (!(event.relatedTarget instanceof Node && parts.search.contains(event.relatedTarget))) {
      close(picker)
    }
  })

  parts.list?.addEventListener('click', event => { onListClick(picker, event) })
}
