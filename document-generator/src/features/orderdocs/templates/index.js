/**
 * Order Documents library (Settings → Features → Advanced Order Documents): ready-made letters, certificates,
 * notices and agreements on the company letterhead. Template format: SCHEMA.md in this folder.
 */
import hr from './hr.js';
import notices from './notices.js';
import orders from './orders.js';
import payments from './payments.js';
import business from './business.js';
import compliance from './compliance.js';
import agreements from './agreements.js';

export const CATEGORIES = [
  { id: 'hr', label: 'Employment & HR', icon: 'users', description: 'Offer, appointment, experience, relieving and other employee letters.' },
  { id: 'orders', label: 'Orders & Sales', icon: 'cart', description: 'Order confirmations, cover letters, dispatch and delivery letters.' },
  { id: 'payments', label: 'Payments & Accounts', icon: 'wallet', description: 'Reminders, balance confirmations, no-dues and payment letters.' },
  { id: 'business', label: 'Business Letters', icon: 'mail', description: 'Forwarding, authorisation, introduction, complaint and thank-you letters.' },
  { id: 'compliance', label: 'Bank, Tax & Declarations', icon: 'building', description: 'Letters to banks and tax offices, NOCs, undertakings and declarations.' },
  { id: 'agreements', label: 'Agreements', icon: 'file-check', description: 'NDA, MoU, service, supply and other agreements.' },
  { id: 'notices', label: 'Notices & Circulars', icon: 'info', description: 'Office notices, circulars and internal memos.' },
];

export const TEMPLATES = [...hr, ...notices, ...orders, ...payments, ...business, ...compliance, ...agreements];
export const TEMPLATE_BY_ID = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));
export const templatesIn = (category) => TEMPLATES.filter((t) => t.category === category);
