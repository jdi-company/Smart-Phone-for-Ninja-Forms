/**
 * Reads the translation files of the plugin (languages/*.po, *.pot): for the
 * tests, which check the files and take the expected texts from them.
 */
const fs = require('fs')
const path = require('path')

const LANGUAGES = path.resolve(__dirname, '..', 'languages')
const DOMAIN = 'smart-phone-addon-for-ninja-forms'

/** The text of a quoted string of a .po file, without the quotes and the escapes. */
function unquote (line, file) {
  try {
    return JSON.parse(line.trim())
  } catch {
    throw new Error(`${path.basename(file)}: not a quoted string: ${line.trim()}`)
  }
}

/**
 * The entries of a .po or .pot file, without the header.
 *
 * @param {string} file Path of the file.
 * @returns {{id: string, text: string, flags: string[]}[]}
 */
function readPo (file) {
  const entries = []

  for (const block of fs.readFileSync(file, 'utf8').split(/\n\s*\n/)) {
    const entry = { id: null, text: null, flags: [] }
    let field = null

    for (const line of block.split('\n')) {
      if (/^(msgctxt|msgid_plural|msgstr\[)/.test(line)) {
        // The plugin has no such strings. With them an entry is more than an
        // original and a text: teach this reader first.
        throw new Error(`${path.basename(file)}: contexts and plurals are not read yet: ${line}`)
      }

      if (line.startsWith('#,')) {
        entry.flags.push(...line.slice(2).split(',').map(flag => flag.trim()))
      } else if (line.startsWith('msgid ')) {
        field = 'id'
        entry.id = unquote(line.slice(6), file)
      } else if (line.startsWith('msgstr ')) {
        field = 'text'
        entry.text = unquote(line.slice(7), file)
      } else if (line.startsWith('"') && field) {
        // A long string goes on in the next lines.
        entry[field] += unquote(line, file)
      }
    }

    if (entry.id) {
      entries.push(entry)
    }
  }

  return entries
}

/**
 * The texts of a compiled .mo file, by the original string.
 *
 * @param {string} file Path of the file.
 * @returns {Map<string, string>}
 */
function readMo (file) {
  const data = fs.readFileSync(file)
  const little = data.readUInt32LE(0) === 0x950412de
  const number = offset => little ? data.readUInt32LE(offset) : data.readUInt32BE(offset)
  const string = table => {
    const length = number(table)
    const start = number(table + 4)

    return data.toString('utf8', start, start + length)
  }
  const texts = new Map()

  for (let index = 0; index < number(8); index++) {
    texts.set(string(number(12) + index * 8), string(number(16) + index * 8))
  }

  return texts
}

/** The template: every string of the plugin. */
function template () {
  return readPo(path.join(LANGUAGES, `${DOMAIN}.pot`))
}

/** The locales the plugin is translated into ("uk", "pt_BR"). */
function locales () {
  return fs.readdirSync(LANGUAGES)
    .map(name => name.match(new RegExp(`^${DOMAIN}-(.+)\\.po$`))?.[1])
    .filter(Boolean)
    .sort()
}

/** The path of a translation file: `extension` is "po" or "mo". */
function fileOf (locale, extension = 'po') {
  return path.join(LANGUAGES, `${DOMAIN}-${locale}.${extension}`)
}

/** The translation of a string of the plugin. */
function translation (locale, id) {
  const entry = readPo(fileOf(locale)).find(found => found.id === id)

  if (!entry?.text) {
    throw new Error(`No translation of "${id}" into ${locale}.`)
  }

  return entry.text
}

module.exports = { readPo, readMo, template, locales, fileOf, translation }
