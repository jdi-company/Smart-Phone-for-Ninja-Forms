/**
 * The part of the Ninja Forms front-end API the plugin uses.
 *
 * Ninja Forms is built on Backbone and Marionette and talks through
 * Backbone.Radio channels. Only what we call is described here.
 */

/** A field of a form: a Backbone model. */
export interface FieldModel {
  /** Unique for every model object: a form that is cleared gets new models. */
  cid: string
  get(name: 'id'): number | string
  get(name: 'type'): string
  get(name: string): unknown
  set(name: string, value: unknown, options?: { silent?: boolean }): void
}

/** A Backbone collection. */
export interface Collection<Model> {
  models: Model[]
}

/** A form: a Backbone model with the collection of its fields. */
export interface FormModel {
  get(name: 'fields'): Collection<FieldModel> | undefined
}

/** The rendered element of a field: a Marionette view. */
export interface FieldView {
  el: HTMLElement
  model: FieldModel
}

/** A Backbone.Radio channel. */
export interface RadioChannel {
  on(event: string, callback: (...args: never[]) => void): void
  request(name: string, ...args: unknown[]): unknown
  /** Answer the requests of this name. */
  reply(name: string, callback: (...args: never[]) => unknown): void
}

/** Backbone.Radio. */
export interface Radio {
  channel(name: string): RadioChannel
}

declare global {
  /** Backbone.Radio on the front end. */
  const nfRadio: Radio
  /** The form builder has no `nfRadio`, only Backbone itself. */
  const Backbone: { Radio?: Radio }
}
