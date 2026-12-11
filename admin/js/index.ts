/**
 * Smart Phone field of Ninja Forms: the settings in the form builder.
 *
 * Runs the settings with a list of countries ("Only Countries", "Exclude
 * Countries", "Country Order") and keeps them and "Default Country"
 * consistent: a choice in one of them disables what is pointless in the
 * others and removes the choices that stopped making sense. Also moves the
 * settings of the older versions to the ones that replaced them.
 */

import '../scss/builder.scss'
import { bindPicker, showPicker } from './country-picker'
import type { PickerState } from './country-picker'

import { ALL, blocked, normalizeOnly, resolve, toList } from './country-rules'
import type { CountrySettings } from './country-rules'
import type { CountryOption } from './country-search'
import type { FieldModel } from '../../public/js/types'

const FIELD_TYPE = 'spn'
/** The type of a setting with a list of countries: its template is countries.html.php. */
const SETTING_TYPE = 'spn-countries'
/** The type of a setting with a group of checkboxes: its template is choices.html.php. */
const CHOICES_TYPE = 'spn-choices'

/** Names of the settings in Ninja Forms (the typo is a part of the saved data). */
const ONLY = 'only_countries'
const EXCLUDE = 'exclude_countries'
const ORDER = 'country_order'
const DEFAULT = 'default_country'
const NUMBER_FORMAT = 'number_format'
/** Replaced by "Country Order" and by the "digits" choice of "Number Format" in 2.0.0. */
const LEGACY_PREFERRED = 'preffered_countries'
const LEGACY_WITHOUT_CODE = 'exclude_country_code_from_submission'

/** A setting of a field type: a Backbone model. */
interface SettingModel {
  get(name: string): unknown
}

/** The rendered element of a setting: a Marionette view. */
interface SettingView {
  el: HTMLElement
}

/** What the settings with a list of countries show: the chosen countries and what can't be added. */
const PICKERS: Partial<Record<string, (settings: CountrySettings) => PickerState>> = {
  [ONLY]: settings => ({
    codes: settings.only,
    blocked: code => blocked.only(settings, code),
    // "All" is what an empty list means: it goes away when a country is added.
    permanent: [ALL]
  }),
  [EXCLUDE]: settings => ({ codes: settings.exclude, blocked: code => blocked.exclude(settings, code) }),
  [ORDER]: settings => ({ codes: settings.preferred, blocked: code => blocked.preferred(settings, code) })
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
 * Show a setting with a list of countries.
 *
 * @param name    The setting.
 * @param field   The field.
 * @param element The rendered setting. The one in the open drawer by default.
 */
function paintPicker (name: string, field: FieldModel, element: ParentNode | null = document.getElementById(name)?.closest('.spn-countries')?.parentElement ?? null): void {
  const state = PICKERS[name]

  if (state && element) {
    showPicker(element, state(read(field)))
  }
}

function sameList (a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

/**
 * Show in "Default Country" which countries can't be selected now.
 */
function paintDefault (select: HTMLSelectElement, field: FieldModel): void {
  const settings = read(field)

  for (const option of select.options) {
    option.disabled = blocked.default(settings, option.value) !== null
  }
}

/** What a setting offers: the countries and, in "Only Countries", the groups of them. */
function choicesOf (setting: SettingModel): CountryOption[] {
  const options: unknown = setting.get('options')

  return (Array.isArray(options) ? options : []).flatMap((option: unknown): CountryOption[] => {
    const { value, label, dial, priority } = (typeof option === 'object' && option !== null ? option : {}) as Record<string, unknown>

    if (typeof value !== 'string' || typeof label !== 'string') {
      return []
    }

    return [{
      value,
      label,
      dial: typeof dial === 'string' && dial !== '' ? dial : undefined,
      priority: typeof priority === 'number' ? priority : undefined
    }]
  })
}

/** The field whose settings are in the drawer: the last one that was rendered there. */
let shown: FieldModel | null = null

function paintAll (field: FieldModel): void {
  // A field can be changed while the drawer shows another one (undo).
  if (field !== shown) {
    return
  }

  const select = document.getElementById(DEFAULT)

  if (select instanceof HTMLSelectElement) {
    paintDefault(select, field)
  }

  for (const name of Object.keys(PICKERS)) {
    paintPicker(name, field)
  }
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
function onRender (setting: SettingModel, field: FieldModel, view: SettingView): void {
  if (field.get('type') !== FIELD_TYPE) {
    return
  }

  shown = field

  if (!onlyBefore.has(field)) {
    onlyBefore.set(field, read(field).only)
  }

  const name = setting.get('name')

  if (typeof name === 'string' && PICKERS[name]) {
    bindPicker(view.el, choicesOf(setting))
    paintPicker(name, field, view.el)

    return
  }

  const select = view.el.querySelector('select')

  if (select) {
    paintDefault(select, field)
  }
}

/**
 * Ninja Forms asks what to save for a changed setting with a list of
 * countries. The hidden input of the setting has the codes separated by
 * commas. "Country Order" is saved so; the other ones are saved as a list,
 * as the multiple select they were before saved them.
 */
function valueToSave (event: Event, _field: FieldModel, _name: string, setting: SettingModel): string | string[] {
  const value = event.target instanceof HTMLInputElement ? event.target.value : ''

  return setting.get('spn_ordered') ? toList(value).join(',') : toList(value)
}

/**
 * Ninja Forms asks what to save for a setting with a group of checkboxes
 * when one of them changes: the list of the ticked ones, in their order. An
 * empty list is a value too ("Valid Number Types": a number of any kind).
 */
function choicesToSave (event: Event): string[] {
  const group = event.target instanceof Element ? event.target.closest('.spn-choices') : null

  return [...group?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked') ?? []].map(input => input.value)
}

function start (): void {
  // Only the form builder has the settings of the fields.
  const radio = typeof Backbone === 'undefined' ? undefined : Backbone.Radio

  if (!radio) {
    return
  }

  radio.channel(`fields-${FIELD_TYPE}`).on('init:fieldModel', migrate)
  radio.channel(SETTING_TYPE).reply('before:updateSetting', valueToSave)
  radio.channel(CHOICES_TYPE).reply('before:updateSetting', choicesToSave)

  for (const name of [...Object.keys(PICKERS), DEFAULT]) {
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
