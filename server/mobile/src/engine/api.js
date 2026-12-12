/**
 * Replaces the desktop's services/api.js inside DocGen Mobile (see vite.config.js): the desktop services call
 * `call(command, args)` and get the same answers from the on-phone engine that the Rust backend gives on a computer.
 */

import { call as engine } from './commands.js';

/**
 * Web app trial (browser only, see lib/license.js): set by the app while it runs on a trial; called before a new
 * document is saved, it throws when no free document is left. null = nothing to check (licensed, Android).
 */
let newDocumentGate = null;
export const setNewDocumentGate = (fn) => {
  newDocumentGate = fn;
};

/** A save that creates a counted document: not an edit, a ledger entry or sample data. */
export function createsDocument(command, args) {
  if (command !== 'document_save') return false;
  const doc = args?.payload?.document || {};
  return !doc.id && doc.document_type !== 'LEDGER_ENTRY' && !doc.is_demo;
}

export async function call(command, args) {
  if (newDocumentGate && createsDocument(command, args)) await newDocumentGate();
  return engine(command, args);
}

export const isTauri = () => false;
