// src/utils.mjs — shared utilities

/**
 * Read all of stdin to a string.
 * Returns empty string if stdin is a TTY (interactive, no piped input).
 */
export function readStdin() {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) {
      resolve('');
      return;
    }
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data',  chunk => { data += chunk; });
    process.stdin.on('end',   ()    => resolve(data));
    process.stdin.on('error', ()    => resolve(''));
  });
}
