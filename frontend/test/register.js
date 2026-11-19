// let Node's own test runner load the app's modules: Vite allows imports without ".js",
// Node does not, so this hook adds the extension when a relative import has none
import { register } from 'node:module';

register('./resolve-hook.js', import.meta.url);
