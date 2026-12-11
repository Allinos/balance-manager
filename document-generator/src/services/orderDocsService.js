import { call } from './api.js';

/** Saved Order Documents (letters, certificates, notices, agreements), newest first. */
export const listOrderDocs = (filter = {}) => call('order_docs_list', { filter });
export const getOrderDoc = async (id) => {
  const d = await call('order_doc_get', { id: Number(id) });
  let fields = {};
  try {
    fields = JSON.parse(d.fields || '{}') || {};
  } catch {
    fields = {};
  }
  return { ...d, fields };
};
/** Save (new when `doc.id` is empty). A new document without a reference gets REF/<year>/<0001>. */
export const saveOrderDoc = (doc) => call('order_doc_save', { doc: { ...doc, fields: JSON.stringify(doc.fields || {}) } });
export const deleteOrderDoc = (id) => call('order_doc_delete', { id: Number(id) });
export const restoreOrderDoc = (id) => call('order_doc_delete', { id: Number(id), restore: true });
export const purgeOrderDoc = (id) => call('order_doc_delete', { id: Number(id), purge: true });
