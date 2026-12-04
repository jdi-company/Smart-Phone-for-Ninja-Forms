/**
 * Where the files of the plugin are: the phone utilities are loaded from
 * there later (utils-loader.ts).
 *
 * The build finds the folder by the address of the running script. That
 * fails when an optimization plugin combines the scripts into one file, so
 * WordPress tells the address itself. Has to be imported first.
 */

declare let __webpack_public_path__: string

declare global {
  interface Window {
    nfSpnAddonDistUrl?: unknown
  }
}

if (typeof window.nfSpnAddonDistUrl === 'string' && window.nfSpnAddonDistUrl !== '') {
  // Read by the code webpack adds to the script, not by ours.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  __webpack_public_path__ = window.nfSpnAddonDistUrl
}

export {}
