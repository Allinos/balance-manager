/**
 * Thin wrapper around Tauri `invoke`. Every call returns plain data or throws an
 * Error whose message is already user-friendly (the Rust side maps technical
 * SQLite/IO errors to readable text and logs the details).
 */

import { invoke } from '@tauri-apps/api/core';

/** Commands that can create a document (counted after the trial, see license.rs). */
const CREATES = new Set(['document_save', 'order_doc_save']);

export const isTauri = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/**
 * @template T
 * @param {string} command
 * @param {Record<string, unknown>} [args]
 * @returns {Promise<T>}
 */
export async function call(command, args) {
  if (!isTauri()) {
    throw new Error('DocGen must be started as a desktop application (npm run app:dev).');
  }
  try {
    const result = await invoke(command, args);
    if (CREATES.has(command)) window.dispatchEvent(new Event('docgen:document-saved'));
    return result;
  } catch (err) {
    const message = typeof err === 'string' ? err : err?.message || 'Something went wrong. Please try again.';
    // After the trial: a new document refused because the free documents are used → the app asks for a license.
    if (CREATES.has(command) && /free documents are used/.test(message)) window.dispatchEvent(new Event('docgen:free-limit'));
    console.error(`[${command}]`, err);
    throw new Error(message);
  }
}
