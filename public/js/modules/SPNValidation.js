/**
 * Class to validate Smart Phone Number Input
 *
 * @since 1.3.0
 */

import intlTelInputWithUtils from 'intl-tel-input/build/js/intlTelInputWithUtils.js'
import $ from 'jquery'

class SPNValidation {
  /**
   * Static method to delete non-numeric and non-plus symbols from phone number input fields.
   * This method is bound to the 'nfFormReady' event, ensuring it runs when Ninja Forms are ready.
   *
   * @param {jQuery} $input - Input element.
   */
  static initInputFilter ($input) {
    if (!$input) {
      return
    }

    // Attach an 'input' event listener on SPN $input inside the NF form
    $input.on('input', function () {
      // Get the current value of the input field
      const currentValue = $(this).val()

      // Remove all non-numeric and non-plus symbols from the current value
      const sanitizedValue = currentValue.replace(/[^\d+]/g, '')

      // Set the input field value to the sanitized value
      $(this).val(sanitizedValue)
    })
  }

  /**
   * International Telephone Input validation on form submits
   *
   * @param {Object} model - Ninja Forms Model.
   * @see https://github.com/jackocnr/intl-tel-input#utilities-script
   */
  static ITIValidation (model) {
    if (!model.attributes.element_templates.includes('spn')) {
      return
    }

    const fieldID = model.get('id')
    const input = document.getElementById('nf-field-' + fieldID)
    const ITI = input ? intlTelInputWithUtils.getInstance(input) : null

    function removeError () {
      Backbone.Radio.channel('fields').request('remove:error', fieldID, 'spn-field-error')
    }

    // The field is not rendered (hidden by conditional logic or located on another part)
    // or the library failed to initialize: do not block the submission.
    if (!ITI) {
      return
    }

    // An empty field is valid here: Ninja Forms itself validates the "required" setting.
    // @see https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/121
    if (input.value.trim() === '') {
      removeError()
      return
    }

    // Define an error map for different validation errors ['Invalid number', 'Invalid country code', 'Too short', 'Too long', 'Invalid number']
    // TODO: Move error map to Ninja Forms UI Editor
    const errorMap = ['Invalid number', 'Invalid number', 'Invalid number', 'Invalid number', 'Invalid number']
    const validationType = input.getAttribute('data-validation-type')
    let isError

    // Perform validation based on the type of validation
    if (validationType === 'precise') {
      isError = !ITI.isValidNumberPrecise()
    } else {
      isError = !ITI.isValidNumber()
    }

    if (isError) {
      // Add Error to Model
      const errorText = errorMap[ITI.getValidationError()] ?? errorMap[0]

      Backbone.Radio.channel('fields').request('add:error', fieldID, 'spn-field-error', errorText)

      $(input).one('change', removeError)
    } else {
      // Remove Error from Model
      removeError()
    }
  }
}

// Initialize SPNValidation when the script is loaded
export { SPNValidation }
