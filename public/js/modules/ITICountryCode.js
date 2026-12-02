/**
 * Class to synchronize the International Telephone Input
 * country code with Ninja Forms & SPN Input
 *
 * @resolve https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/1
 * @since 1.2.0
 */

import intlTelInputWithUtils from 'intl-tel-input/build/js/intlTelInputWithUtils.js'

class ITICountryCode {
  /**
   * Constructor method to initialize class
   */
  constructor () {
    // Phone numbers to submit, by field ID. Kept in memory because a field
    // may not be in the DOM on submit (multi-part forms, conditional logic).
    this.numbers = new Map()
  }

  /**
   * Method to initialize the class
   */
  syncWithSPN () {
    // Listen to the 'change:modelValue' event on the 'fields' channel
    this._listenTo(Backbone.Radio.channel('fields'), 'change:modelValue', this._syncHiddenInput)
    // Listen to the 'before:submit' event on the 'fields' channel
    this._listenTo(Backbone.Radio.channel('fields'), 'before:submit', this._submitNewPhoneNumber)
  }

  /**
   * Method to build the phone number to submit from the visible input.
   *
   * The number is built by intl-tel-input itself, so a dial code typed by the
   * user (or put there by browser autofill) is never added a second time.
   *
   * @param {HTMLInputElement} input - Visible phone input.
   * @returns {string|null} Phone number or null if it can't be built now.
   * @private
   */
  _buildNumber (input) {
    const value = input.value.trim()

    if (value === '') {
      return ''
    }

    const iti = intlTelInputWithUtils.getInstance(input)

    if (!iti) {
      return null
    }

    const dialCode = iti.getSelectedCountryData()?.dialCode
    let number = iti.getNumber()

    if (!number) {
      // Fallback if the utils can't format the number.
      const digits = value.replace(/[^\d+]/g, '')
      number = digits.startsWith('+') || !dialCode ? digits : '+' + dialCode + digits
    }

    const exclude = String(input.getAttribute('data-exclude-country-code-from-submission')) === '1'

    if (!exclude) {
      return number
    }

    // Keep the number as the user typed it, only without the dial code.
    if (!value.startsWith('+')) {
      return value
    }

    return dialCode && number.startsWith('+' + dialCode) ? number.slice(dialCode.length + 1) : number
  }

  /**
   * Method to sync phone number
   * @param {Backbone.Model} model - Backbone Model
   * @private
   */
  _syncHiddenInput (model) {
    if (model.get('type') !== 'spn') {
      return
    }

    const modelID = model.get('id')
    const input = document.getElementById('nf-field-' + modelID)

    // The field is not rendered now: keep the last known number.
    if (!input) {
      return
    }

    const number = this._buildNumber(input)

    if (number === null) {
      return
    }

    this.numbers.set(modelID, number)

    const hidden = document.getElementById('nf-field-' + modelID + '-hidden')

    if (hidden) {
      hidden.value = number
    }
  }

  /**
   * Method to submit phone number with country code in the backend
   * It replaces "view" input value with the built phone number
   *
   * @param {Backbone.Model} model - Backbone Model
   * @private
   */
  _submitNewPhoneNumber (model) {
    if (model.get('type') !== 'spn') {
      return
    }

    // Refresh the number: the country could be changed after the last input.
    this._syncHiddenInput(model)

    const modelID = model.get('id')

    if (this.numbers.has(modelID)) {
      model.set('value', this.numbers.get(modelID))
    }
  }

  /**
   * Method to start listening to events.
   * It uses to prevent extending Marionette
   *
   * @param {Backbone.Radio.Channel} channel - Channel to listen to
   * @param {string} event - Event to listen for
   * @param {Function} callback - Callback to execute when event is triggered
   * @private
   */
  _listenTo (channel, event, callback) {
    channel.on(event, callback.bind(this))
  }
}

export { ITICountryCode }
