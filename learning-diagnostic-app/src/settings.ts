// Public addresses only. These are safe to publish. Secret keys never belong in this repository.
// Leave blank until the secure backend is connected: the app then says honestly that it is not open yet.
export const API_URL: string = import.meta.env.VITE_API_URL ?? '';
export const AUTH_URL: string = import.meta.env.VITE_AUTH_URL ?? '';
export const PUBLISHABLE_KEY: string = import.meta.env.VITE_PUBLISHABLE_KEY ?? '';
export const WEBSITE = '../index.html';
export const CONTACT = 'avibognest@gmail.com';
