/**
 * Smart Phone field of Ninja Forms: the settings in the form builder.
 *
 * Keeps "Only Countries", "Exclude Countries", "Country Order" and
 * "Default Country" consistent: a choice in one of them disables what is
 * pointless in the others and removes the choices that stopped making sense.
 * Also runs the "Country Order" setting and moves the settings of the older
 * versions to the ones that replaced them.
 */

import '../scss/builder.scss'
import { bindOrder, showOrder } from './country-order'

import { ALL, isDisabled, normalizeOnly, resolve, toList } from './country-rules'
import type { CountrySettings } from './country-rules'
import type { FieldModel } from '../../public/js/types'

const FIELD_TYPE = 'spn'

/** Names of the settings in Ninja Forms (the typo is a part of the saved data). */
const ONLY = 'only_countries'
const EXCLUDE = 'exclude_countries'
const ORDER = 'country_order'
const DEFAULT = 'default_country'
const NUMBER_FORMAT = 'number_format'
/** Replaced by "Country Order" and by the "digits" choice of "Number Format" in 2.0.0. */
const LEGACY_PREFERRED = 'preffered_countries'
const LEGACY_WITHOUT_CODE = 'exclude_country_code_from_submission'

/** The rendered element of a setting: a Marionette view. */
interface SettingView {
  el: HTMLElement
}

/** Which rule disables the options of which setting. */
const RULES: Partial<Record<string, (settings: CountrySettings, code: string) => boolean>> = {
  [ONLY]: isDisabled.only,
  [EXCLUDE]: isDisabled.exclude,
  [DEFAULT]: isDisabled.default
}

function read (field: FieldModel): CountrySettings {
  const only = toList(field.get(ONLY))

  return {
    only: only.length > 0 ? only : [ALL],
    exclude: toList(field.get(EXCLUDE)),
    preferred: toList(field.get(ORDER))
  }
}

/**
 * Is a toggle of the builder on? It is saved as 1 or 0. A form made by code
 * or imported can have a text, which is read as the form on the site reads
 * it (Ninja_Forms_Spn_Addon_Field::is_on()): "false" is off.
 */
function isOn (value: unknown): boolean {
  if (typeof value === 'string') {
    return !['', '0', 'false'].includes(value.trim().toLowerCase())
  }

  return Boolean(value) && !(Array.isArray(value) && value.length === 0)
}

/**
 * A field saved by a version before 2.0.0: move "Preferred Countries" to
 * "Country Order" and "Exclude country code from the submission" to "Number
 * Format". The old settings are emptied, so the new ones can be changed
 * freely afterwards. The form on the site reads the old ones the same way
 * until the form is saved (Ninja_Forms_Spn_Addon_Field::with_current_settings()).
 */
function migrate (field: FieldModel): void {
  const preferred = toList(field.get(LEGACY_PREFERRED))

  if (preferred.length > 0) {
    if (toList(field.get(ORDER)).length === 0) {
      field.set(ORDER, preferred.join(','), { silent: true })
    }

    field.set(LEGACY_PREFERRED, '', { silent: true })
  }

  const withoutCode = field.get(LEGACY_WITHOUT_CODE)

  if (isOn(withoutCode)) {
    field.set(NUMBER_FORMAT, 'digits', { silent: true })
  }

  // Also a value that is off but is not the 0 of a toggle ("false").
  if (withoutCode !== undefined && withoutCode !== 0) {
    field.set(LEGACY_WITHOUT_CODE, 0, { silent: true })
  }
}

/**
 * Show "Country Order" of the field.
 *
 * @param field   The field.
 * @param element The rendered setting. The one in the open drawer by default.
 */
function paintOrder (field: FieldModel, element: ParentNode = document): void {
  const settings = read(field)

  showOrder(element, settings.preferred, code => isDisabled.preferred(settings, code))
}

function sameList (a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

/**
 * Show the settings of the field in a rendered select: what is selected and
 * what can't be selected now.
 */
function paint (select: HTMLSelectElement, field: FieldModel): void {
  const disabled = RULES[select.id]

  if (!disabled) {
    return
  }

  const settings = read(field)
  const selected = select.multiple ? toList(field.get(select.id)) : null

  for (const option of select.options) {
    option.disabled = disabled(settings, option.value)

    if (selected) {
      option.selected = selected.includes(option.value) || (select.id === ONLY && selected.length === 0 && option.value === ALL)
    }
  }
}

/** The select of a setting in the open drawer of the builder. */
function findSelect (name: string): HTMLSelectElement | null {
  const element = document.getElementById(name)

  return element instanceof HTMLSelectElement ? element : null
}

/** The field whose settings are in the drawer: the last one that was rendered there. */
let shown: FieldModel | null = null

function paintAll (field: FieldModel): void {
  // A field can be changed while the drawer shows another one (undo).
  if (field !== shown) {
    return
  }

  for (const name of Object.keys(RULES)) {
    const select = findSelect(name)

    if (select) {
      paint(select, field)
    }
  }

  paintOrder(field)
}

/** What "Only Countries" was before the change that is handled now. */
const onlyBefore = new WeakMap<FieldModel, string[]>()
/** Fields whose settings are being corrected: the corrections are not handled as changes. */
const correcting = new WeakSet<FieldModel>()

/**
 * A country setting of a field was changed: correct the other ones.
 */
function onChange (field: FieldModel): void {
  if (field.get('type') !== FIELD_TYPE || correcting.has(field)) {
    return
  }

  correcting.add(field)

  try {
    const current = read(field)
    const only = normalizeOnly(current.only, onlyBefore.get(field) ?? current.only)
    const resolved = resolve({ ...current, only })
    const changes: Array<[string, string[], string[]]> = [
      [ONLY, toList(field.get(ONLY)), resolved.only],
      [EXCLUDE, current.exclude, resolved.exclude]
    ]

    for (const [name, before, after] of changes) {
      if (!sameList(before, after)) {
        field.set(name, after)
      }
    }

    // "Country Order" is saved as a string: its order matters.
    if (!sameList(current.preferred, resolved.preferred)) {
      field.set(ORDER, resolved.preferred.join(','))
    }

    onlyBefore.set(field, resolved.only)
  } finally {
    correcting.delete(field)
  }

  paintAll(field)
}

/** Ninja Forms has rendered a setting of a field in the drawer. */
function onRender (_setting: unknown, field: FieldModel, view: SettingView): void {
  if (field.get('type') !== FIELD_TYPE) {
    return
  }

  shown = field

  if (!onlyBefore.has(field)) {
    onlyBefore.set(field, read(field).only)
  }

  if (view.el.querySelector('.spn-country-order')) {
    // The drawer can still hold the setting of the field that was open before.
    bindOrder(view.el)
    paintOrder(field, view.el)

    return
  }

  const select = view.el.querySelector('select')

  if (select) {
    paint(select, field)
  }
}

function start (): void {
  // Only the form builder has the settings of the fields.
  const radio = typeof Backbone === 'undefined' ? undefined : Backbone.Radio

  if (!radio) {
    return
  }

  radio.channel(`fields-${FIELD_TYPE}`).on('init:fieldModel', migrate)

  for (const name of [...Object.keys(RULES), ORDER]) {
    radio.channel(`setting-${name}`).on('render:setting', onRender)
  }

  for (const name of [ONLY, EXCLUDE, ORDER]) {
    radio.channel(`fieldSetting-${name}`).on('update:setting', onChange)
  }
}

// The scripts of the builder are printed after this one: wait for them.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start)
} else {
  start()
}
