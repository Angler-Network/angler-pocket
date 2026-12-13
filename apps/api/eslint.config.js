import base from '../../eslint.config.base.js'

// The browser scripts of the landing page are plain JavaScript served as they are, and the motion library is vendored.
export default [{ ignores: ['public/**'] }, ...base]
