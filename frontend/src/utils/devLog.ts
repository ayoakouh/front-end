// Opt-in debug logging.
//
// The app runs `npm run dev` inside Docker, so `import.meta.env.DEV` is TRUE
// during evaluation. Gating only on DEV would still print to the console, and
// the subject requires a clean console. So logs are silent unless you opt in:
//
//   frontend/.env.local   ->   VITE_DEBUG_LOGS=true
//
// (restart the frontend container / vite after changing it)

const enabled = import.meta.env.DEV && import.meta.env.VITE_DEBUG_LOGS === 'true'

export function devLog(...args: unknown[]): void {
    if (enabled) console.log(...args)
}

export function devWarn(...args: unknown[]): void {
    if (enabled) console.warn(...args)
}

export function devError(...args: unknown[]): void {
    if (enabled) console.error(...args)
}
