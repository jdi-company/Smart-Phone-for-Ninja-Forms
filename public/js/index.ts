/**
 * Smart Phone field of Ninja Forms: the front end.
 *
 * Ninja Forms tells when a field is rendered, changed, validated and
 * submitted; every Smart Phone field on the page gets its own PhoneField.
 */

import './public-path'
import 'intl-tel-input/styles'
import '../scss/ninja-forms-spn-addon-public.scss'
import { loadTexts, textsReady } from './locale'
import { PhoneField } from './phone-field'
import type { FieldState } from './phone-field'
import type { Collection, FieldModel, FieldView, FormModel } from './types'

const FIELD_TYPE = 'spn'
const ERROR_ID = 'spn-field-error'

/** Ninja Forms prints the text of an error as HTML. */
function escapeHtml (text: string): string {
  return text.replace(/[&<>"']/g, character => `&#${String(character.charCodeAt(0))};`)
}

/** The rendered field of every model, while it is on the page. */
const fields = new WeakMap<FieldModel, PhoneField>()
/**
 * What the fields keep between their renders. By the model object: a form
 * that is cleared after the submission gets new models and starts clean.
 */
const states = new WeakMap<FieldModel, FieldState>()

/**
 * Every field that is not destroyed yet. The library keeps its instances
 * until they are destroyed, and Ninja Forms does not tell when it removes a
 * field, so the removed ones are looked for from time to time.
 */
const live = new Set<PhoneField>()

/**
 * The input of the last render of every model. A field waits for the texts
 * of its language, and it can be rendered again meanwhile: only the last
 * render gets the field.
 */
const rendered = new WeakMap<FieldModel, HTMLInputElement>()

/** Stops waiting for the visitor to correct the number of a field with an error. */
const corrections = new WeakMap<FieldModel, AbortController>()

function destroyGone (): void {
  for (const field of live) {
    if (field.isGone()) {
      field.destroy()
      live.delete(field)
    }
  }
}

function stateOf (model: FieldModel): FieldState {
  let state = states.get(model)

  if (!state) {
    state = {}
    states.set(model, state)
  }

  return state
}

/**
 * Create the phone field of a model inside the rendered element.
 */
function create (model: FieldModel, element: ParentNode): void {
  const input = element.querySelector<HTMLInputElement>('input[type="tel"]')

  const previous = fields.get(model)

  if (previous) {
    previous.destroy()
    live.delete(previous)
    fields.delete(model)
  }

  destroyGone()

  if (!input) {
    return
  }

  rendered.set(model, input)

  // The texts of the country list in the language of the page are a
  // separate file. Until it arrives the field is a plain phone input.
  const locale = input.dataset.locale

  if (!textsReady(locale)) {
    void loadTexts(locale).then(() => {
      // The field could be rendered again meanwhile, into the same element
      // or into a new one (Ninja Forms makes a new view when a field is shown
      // again): that render waits for the texts itself, and the input of
      // this one is not on the page any more. The element may be out of the
      // page for another reason (a popup that is not open), as it may be when
      // a field is rendered: the field is created all the same.
      if (rendered.get(model) === input && element.contains(input) && !fields.has(model)) {
        createKeepingFocus(model, element, input)
      }
    })

    return
  }

  const hidden = element.querySelector<HTMLInputElement>('input[type="hidden"]')
  // The number can be built only when the phone utilities are loaded.
  const field: PhoneField = new PhoneField(
    model,
    input,
    hidden,
    stateOf(model),
    () => { remember(model, field) },
    // The visitor sees what is wrong with the number before the form is submitted.
    () => { showValidity(model, field) }
  )

  fields.set(model, field)
  live.add(field)
  field.init()

  // A field can be rendered with a value: a default one or what was typed
  // before. The element may be not on the page yet at this moment.
  remember(model, field)
}

/**
 * Create the field of an input the visitor could already use. The library
 * moves the input into its own element, which takes the focus away: a visitor
 * who is typing would lose the rest of the number.
 */
function createKeepingFocus (model: FieldModel, element: ParentNode, input: HTMLInputElement): void {
  const focused = document.activeElement === input
  const start = input.selectionStart
  const fromEnd = input.value.length - (input.selectionEnd ?? input.value.length)

  create(model, element)

  if (!focused || !input.isConnected) {
    return
  }

  input.focus({ preventScroll: true })

  try {
    // The value could be formatted meanwhile: the end of the number is the
    // place the visitor types at.
    const end = Math.max(0, input.value.length - fromEnd)

    input.setSelectionRange(fromEnd === 0 ? end : Math.min(start ?? end, end), end)
  } catch {
    // The browser does not let a script move the caret of this input.
  }
}

/** Ninja Forms has rendered a Smart Phone field (for the first time or again). */
function onRender (view: FieldView): void {
  create(view.model, view.el)
}

/**
 * The forms can be rendered before this script runs, for example when an
 * optimization plugin delays it: pick up the fields that are already there.
 */
function createRendered (): void {
  const forms = nfRadio.channel('app').request('get:forms') as Collection<FormModel> | undefined

  for (const form of forms?.models ?? []) {
    for (const model of form.get('fields')?.models ?? []) {
      const element = document.getElementById(`nf-field-${String(model.get('id'))}`)?.closest('.nf-field-element')

      if (model.get('type') === FIELD_TYPE && element && !fields.has(model)) {
        create(model, element)
      }
    }
  }
}

/**
 * Remember the number to submit and mirror it in the hidden input of the field.
 */
function remember (model: FieldModel, field: PhoneField): void {
  const number = field.number()

  if (number === null) {
    // The library does not work for this field: Ninja Forms submits what is
    // typed, and a number remembered earlier must not replace it.
    delete stateOf(model).number

    return
  }

  stateOf(model).number = number

  if (field.hidden) {
    field.hidden.value = number
  }
}

/**
 * The field of a model. A script of a theme can take a form out of the page
 * and put the same elements back later (a popup): a field that was destroyed
 * meanwhile is created again.
 */
function fieldOf (model: FieldModel): PhoneField | undefined {
  const field = fields.get(model)
  const element = field?.isDestroyed() && field.input.isConnected ? field.input.closest('.nf-field-element') : null

  if (element) {
    create(model, element)
  }

  return fields.get(model)
}

/** The value of a field was changed. */
function syncNumber (model: FieldModel): void {
  if (model.get('type') !== FIELD_TYPE) {
    return
  }

  const field = fieldOf(model)

  // The field is not on the page now: keep the last known number.
  if (field && field.input.isConnected) {
    remember(model, field)
  }
}

/** Give Ninja Forms the full number instead of what is typed in the input. */
function onBeforeSubmit (model: FieldModel): void {
  if (model.get('type') !== FIELD_TYPE) {
    return
  }

  destroyGone()

  // The country could be changed after the last input.
  syncNumber(model)

  const number = stateOf(model).number

  if (number !== undefined) {
    model.set('value', number)
  }
}

/**
 * Show the error of an invalid number under the field, or remove it.
 *
 * A field that is not on the page (hidden by Conditional Logic, another
 * part of the form) or was not initialized has no error: it does not block
 * the submission.
 */
function showValidity (model: FieldModel, field: PhoneField | undefined): void {
  const id = model.get('id')
  const removeError = (): void => {
    corrections.get(model)?.abort()
    corrections.delete(model)
    nfRadio.channel('fields').request('remove:error', id, ERROR_ID)
  }

  // Ninja Forms keeps the text of an error it already shows, and what is
  // wrong with the number can be another thing now. Also an error of the
  // field that was hidden after it was shown.
  removeError()

  if (field?.validity() !== 'invalid') {
    return
  }

  nfRadio.channel('fields').request('add:error', id, ERROR_ID, escapeHtml(field.errorMessage()))

  const correction = new AbortController()

  corrections.set(model, correction)

  // Another country changes the number too: it is checked when the field is left.
  field.input.addEventListener('countrychange', removeError, { signal: correction.signal })

  // While the visitor types, the error stays until the number is right.
  for (const event of ['input', 'change']) {
    field.input.addEventListener(event, () => {
      if (field.validity() !== 'invalid') {
        removeError()
      }
    }, { signal: correction.signal })
  }
}

/** Ninja Forms validates the fields before the submission. */
function onValidate (model: FieldModel): void {
  if (model.get('type') === FIELD_TYPE) {
    showValidity(model, fieldOf(model))
  }
}

// Without Ninja Forms on the page there is nothing to do.
if (typeof nfRadio !== 'undefined') {
  nfRadio.channel(FIELD_TYPE).on('render:view', onRender)
  nfRadio.channel('fields').on('change:modelValue', syncNumber)
  nfRadio.channel('fields').on('before:submit', onBeforeSubmit)
  nfRadio.channel('submit').on('validate:field', onValidate)

  createRendered()
}
