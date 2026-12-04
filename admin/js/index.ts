/**
 * Smart Phone field of Ninja Forms: the settings in the form builder.
 *
 * Keeps "Only Countries", "Exclude Countries", "Preferred Countries" and
 * "Default Country" consistent: a choice in one of them disables what is
 * pointless in the others and removes the choices that stopped making sense.
 */

import { ALL, isDisabled, normalizeOnly, resolve, toList } from './country-rules'
import type { CountrySettings } from './country-rules'
import type { FieldModel } from '../../public/js/types'

const FIELD_TYPE = 'spn'

/** Names of the settings in Ninja Forms (the typo is a part of the saved data). */
const ONLY = 'only_countries'
const EXCLUDE = 'exclude_countries'
const PREFERRED = 'preffered_countries'
const DEFAULT = 'default_country'

/** The rendered element of a setting: a Marionette view. */
interface SettingView {
  el: HTMLElement
}

/** Which rule disables the options of which setting. */
const RULES: Partial<Record<string, (settings: CountrySettings, code: string) => boolean>> = {
  [ONLY]: isDisabled.only,
  [EXCLUDE]: isDisabled.exclude,
  [PREFERRED]: isDisabled.preferred,
  [DEFAULT]: isDisabled.default
}

function read (field: FieldModel): CountrySettings {
  const only = toList(field.get(ONLY))

  return {
    only: only.length > 0 ? only : [ALL],
    exclude: toList(field.get(EXCLUDE)),
    preferred: toList(field.get(PREFERRED))
  }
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
      [EXCLUDE, current.exclude, resolved.exclude],
      [PREFERRED, current.preferred, resolved.preferred]
    ]

    for (const [name, before, after] of changes) {
      if (!sameList(before, after)) {
        field.set(name, after)
      }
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

  for (const name of Object.keys(RULES)) {
    radio.channel(`setting-${name}`).on('render:setting', onRender)
  }

  for (const name of [ONLY, EXCLUDE, PREFERRED]) {
    radio.channel(`fieldSetting-${name}`).on('update:setting', onChange)
  }
}

// The scripts of the builder are printed after this one: wait for them.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start)
} else {
  start()
}
