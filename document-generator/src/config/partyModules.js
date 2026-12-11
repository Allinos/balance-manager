/**
 * Optional Customers and Vendors modules. Both are off by default: saved parties still fill in documents
 * (type a name in the editor), and a module adds a screen to list, search, add, edit and archive them.
 * Each is switched on or off on its own together as one feature (Settings → Features, or + Add More in the sidebar).
 */
export const PARTY_MODULES = [
  {
    kind: 'customer',
    setting: 'customersModule',
    label: 'Customers',
    singular: 'customer',
    icon: 'users',
    description: 'People and businesses you sell to: contact details, GSTIN, addresses and how many documents each has.',
  },
  {
    kind: 'vendor',
    setting: 'vendorsModule',
    label: 'Vendors',
    singular: 'vendor',
    icon: 'truck',
    description: 'Suppliers you buy from: for purchase orders, purchase bills, payment vouchers and work orders.',
  },
];

export const moduleFor = (kind) => PARTY_MODULES.find((m) => m.kind === kind) || PARTY_MODULES[0];

/** The modules switched on in settings. */
export const enabledModules = (settings) => PARTY_MODULES.filter((m) => settings?.[m.setting]);

/** Customers & Vendors as one feature (Settings → Features): switching it on or off sets both modules. */
export const PARTY_FEATURE = {
  id: 'parties',
  label: 'Customers & Vendors',
  icon: 'users',
  description: 'Screens to list, search, add, edit and archive the people you sell to and the suppliers you buy from.',
};
/** Payment & Ledger (Settings → Features): payments on bills, I'll get / I'll give balances and each profile's ledger. */
export const LEDGER_FEATURE = {
  id: 'ledger',
  setting: 'ledgerModule',
  label: 'Payment & Ledger',
  icon: 'wallet',
  description: "Take payments on bills (paid in full, partial or credit), record payments from each customer and vendor, and see I'll get / I'll give balances with a running ledger.",
};
/** Advanced Order Documents (Settings → Features, + Add More): the Order Documents library of letters, certificates and agreements. */
export const ORDER_DOCS_FEATURE = {
  id: 'orderdocs',
  setting: 'orderDocsModule',
  label: 'Advanced Order Documents',
  icon: 'file-check',
  description: 'A library of ready-made business documents on your letterhead: offer, appointment and experience letters, order confirmations, forwarding letters, payment reminders, NOCs, agreements and more.',
};
export const orderDocsOn = (settings) => !!settings?.[ORDER_DOCS_FEATURE.setting];
export const partyFeatureOn = (settings) => PARTY_MODULES.every((m) => settings?.[m.setting]);
export const partyFeatureValue = (on) => Object.fromEntries(PARTY_MODULES.map((m) => [m.setting, on]));

export const PARTY_KIND_OPTIONS = [
  { value: 'customer', label: 'Customer' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'both', label: 'Both' },
];
