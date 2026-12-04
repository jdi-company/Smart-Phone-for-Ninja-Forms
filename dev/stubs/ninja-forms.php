<?php
/**
 * What PHPStan has to know about Ninja Forms to check the plugin.
 *
 * Only the declarations the plugin uses, without the code: Ninja Forms is not
 * installed where the analysis runs. Taken from Ninja Forms 3.16.
 *
 * @package Ninja_Forms_Spn_Addon
 */

/**
 * A field of Ninja Forms.
 */
abstract class NF_Abstracts_Field {

	/** @var string */
	protected $_name = '';

	/** @var string */
	protected $_nicename = '';

	/** @var string */
	protected $_section = '';

	/** @var string */
	protected $_icon = '';

	/** @var string */
	protected $_type = '';

	/** @var string|string[] */
	protected $_templates = '';

	/** @var array<string, array<string, mixed>> */
	protected $_settings = array();

	/** @var string[] */
	protected $_settings_exclude = array();

	public function __construct() {}

	/**
	 * The "required" check.
	 *
	 * @param array<string, mixed> $field Settings of the field with the submitted value.
	 * @param array<string, mixed> $data  Data of the submitted form.
	 * @return array<string, string> Empty, or the error of the field: its slug and message.
	 */
	public function validate( $field, $data ) {}
}

abstract class NF_Abstracts_Input extends NF_Abstracts_Field {}

class NF_Fields_Textbox extends NF_Abstracts_Input {}

class NF_Fields_Phone extends NF_Fields_Textbox {}
