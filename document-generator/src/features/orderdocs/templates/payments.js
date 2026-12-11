/**
 * Payments & Accounts letters. Format: SCHEMA.md in this folder.
 */

const P = (...parts) => parts.filter((p) => p && String(p).trim()).join('\n\n');
const lines = (t) => String(t || '').split('\n').map((s) => s.trim()).filter(Boolean);
const list = (items) => items.filter(Boolean).map((l) => `- ${l}`).join('\n');
const amt = (c, x) => (x ? c.money(x) : '');
const dated = (c, x) => (x ? ` dated ${c.date(x)}` : '');

const recipient = (label = 'Customer name', placeholder = 'e.g. Sharma Traders') => [
  { key: 'name', label, required: true, placeholder },
  { key: 'address', label: 'Address', type: 'textarea', placeholder: 'Street, city, PIN / postcode' },
];
const invoicesField = {
  key: 'invoices', label: 'Invoices outstanding', type: 'textarea',
  placeholder: 'One per line, e.g. INV-1042 dated 05/10/2026 — ₹1,20,000',
};
const bankField = {
  key: 'bank', label: 'Our bank details (optional)', type: 'textarea',
  placeholder: 'Bank, account name, account no., IFSC / SWIFT / sort code',
};
const invoiceBlock = (v) => (v.invoices ? `**Details of outstanding invoices**\n${list(lines(v.invoices))}` : '');
const bankBlock = (v) => (v.bank ? `**Bank details for payment**\n${v.bank}` : '');

/** @type {import('./types').LetterTemplate[]} */
export default [
  {
    id: 'payment-reminder-friendly',
    category: 'payments',
    title: 'Payment Reminder (Friendly)',
    description: 'A polite first reminder to a customer about an invoice that is due or recently overdue.',
    keywords: ['first reminder', 'overdue invoice', 'outstanding payment', 'dunning letter'],
    layout: 'letter',
    fields: [
      ...recipient(),
      { key: 'amount', label: 'Amount due', type: 'money', required: true, half: true },
      { key: 'dueDate', label: 'Due date', type: 'date', half: true },
      invoicesField,
      bankField,
      { key: 'contact', label: 'Accounts contact', placeholder: 'e.g. Meena, Accounts, 98xxxxxx21' },
    ],
    to: (v) => [v.name, v.address],
    subject: () => 'Friendly reminder: payment due',
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `We hope this finds you well. This is a friendly reminder that an amount of ${amt(c, v.amount)} ${v.dueDate ? `was due for payment on ${c.date(v.dueDate)}` : 'is now due for payment'} and remains outstanding in our books.`,
      invoiceBlock(v),
      'It is possible that the payment is already on its way or that the invoice has been overlooked. If so, please ignore this reminder. Otherwise, we would be grateful if you could arrange the payment at your earliest convenience.',
      bankBlock(v),
      `If you have any query about the invoice${v.contact ? `, please contact ${v.contact}` : ', please let us know and we will resolve it promptly'}. Thank you for your continued business.`,
    ),
  },
  {
    id: 'payment-reminder-second',
    category: 'payments',
    title: 'Second Payment Reminder',
    description: 'A firmer follow-up when the first reminder has gone unanswered, asking for payment by a specific date.',
    keywords: ['overdue reminder', 'follow-up reminder', 'outstanding dues'],
    layout: 'letter',
    fields: [
      ...recipient(),
      { key: 'amount', label: 'Amount overdue', type: 'money', required: true, half: true },
      { key: 'payBy', label: 'Pay by', type: 'date', required: true, half: true },
      { key: 'firstReminder', label: 'First reminder sent on', type: 'date', half: true },
      { key: 'dueDate', label: 'Original due date', type: 'date', half: true },
      invoicesField,
      bankField,
    ],
    to: (v) => [v.name, v.address],
    subject: () => 'Second reminder: overdue payment',
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `${v.firstReminder ? `We refer to our reminder dated ${c.date(v.firstReminder)}. ` : ''}According to our records, an amount of ${amt(c, v.amount)}${v.dueDate ? `, due on ${c.date(v.dueDate)},` : ''} is still outstanding and we have not yet received payment or any communication from you.`,
      invoiceBlock(v),
      `We request you to clear the outstanding amount on or before ${c.date(v.payBy)}. If there is a dispute or any reason the payment is being held back, please let us know immediately so that we can resolve it.`,
      bankBlock(v),
      'If you have already made the payment, kindly share the transaction details so that we can update our records. We value our relationship and look forward to your prompt response.',
    ),
  },
  {
    id: 'final-payment-notice',
    category: 'payments',
    title: 'Final Payment Notice',
    description: 'Final notice before legal action for recovery of overdue dues; firm, factual and without prejudice to your rights.',
    keywords: ['final reminder', 'demand letter', 'recovery notice', 'legal action', 'last reminder'],
    layout: 'letter',
    fields: [
      ...recipient(),
      { key: 'amount', label: 'Amount overdue', type: 'money', required: true, half: true },
      { key: 'payBy', label: 'Final date for payment', type: 'date', required: true, half: true },
      invoicesField,
      { key: 'reminders', label: 'Earlier reminders', placeholder: 'e.g. letters dated 10/11/2026 and 25/11/2026' },
      bankField,
    ],
    to: (v) => [v.name, v.address],
    subject: () => 'Final notice for payment of overdue dues',
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `Despite our earlier reminders${v.reminders ? ` (${v.reminders})` : ''}, an amount of ${amt(c, v.amount)} remains unpaid on your account with ${c.company.name}. The goods / services concerned were supplied as ordered, and no dispute about them has been raised with us.`,
      invoiceBlock(v),
      `We now call upon you to pay the full outstanding amount on or before **${c.date(v.payBy)}**.`,
      'If payment is not received by that date, we will have no option but to initiate appropriate legal proceedings for recovery of the amount, together with interest and costs as permitted by law, without any further notice to you. We would much prefer to avoid this.',
      bankBlock(v),
      'If you have already paid, please send us the payment details so that we can reconcile our records. If you wish to propose a payment schedule, please contact us before the date above.',
      'This letter is issued without prejudice to our rights and remedies, all of which are expressly reserved.',
    ),
    closing: 'Yours faithfully,',
  },
  {
    id: 'payment-received-acknowledgement',
    category: 'payments',
    title: 'Payment Received Acknowledgement',
    description: 'Acknowledges receipt of a payment from a customer, with mode, reference and any balance still due.',
    keywords: ['payment receipt letter', 'acknowledgement of payment', 'receipt confirmation'],
    layout: 'letter',
    fields: [
      ...recipient(),
      { key: 'amount', label: 'Amount received', type: 'money', required: true, half: true },
      { key: 'receivedOn', label: 'Received on', type: 'date', required: true, half: true, default: (c) => c.today },
      { key: 'mode', label: 'Mode', type: 'select', options: ['Bank transfer', 'Cheque', 'Demand draft', 'UPI', 'Card', 'Cash'], default: 'Bank transfer', half: true },
      { key: 'txnRef', label: 'Cheque / transaction ref.', half: true },
      { key: 'against', label: 'Against invoice(s)', placeholder: 'e.g. INV-1042 and INV-1057' },
      { key: 'balance', label: 'Balance still due (if any)', type: 'money' },
    ],
    to: (v) => [v.name, v.address],
    subject: () => 'Acknowledgement of payment received',
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `We thank you for your payment and acknowledge receipt of ${amt(c, v.amount)}${c.words ? ` (${c.words(v.amount)})` : ''} on ${c.date(v.receivedOn)}${v.mode ? ` by ${v.mode.toLowerCase()}` : ''}${v.txnRef ? `, reference ${v.txnRef}` : ''}${v.against ? `, against ${v.against}` : ''}.`,
      v.mode === 'Cheque' ? 'This acknowledgement is subject to realisation of the cheque.' : '',
      v.balance ? `After adjusting this payment, a balance of ${amt(c, v.balance)} remains outstanding on your account. We would appreciate its payment as per the agreed terms.` : 'The amount has been credited to your account in our books.',
      'Thank you for your prompt payment and continued business.',
    ),
  },
  {
    id: 'balance-confirmation-request',
    category: 'payments',
    title: 'Balance Confirmation Request',
    description: 'Asks a customer or supplier to confirm the ledger balance as on a date, with a confirmation slip to sign and return.',
    keywords: ['ledger confirmation', 'confirmation of balance', 'account confirmation', 'audit confirmation'],
    layout: 'letter',
    fields: [
      ...recipient('Party name', 'e.g. Sharma Traders'),
      { key: 'asOn', label: 'Balance as on', type: 'date', required: true, half: true },
      { key: 'balance', label: 'Balance as per our books', type: 'money', required: true, half: true },
      { key: 'side', label: 'Balance is', type: 'select', options: ['Due from you (receivable)', 'Due to you (payable)'], default: 'Due from you (receivable)' },
      { key: 'replyBy', label: 'Reply by', type: 'date', half: true },
      { key: 'contact', label: 'Send replies to', half: true, placeholder: 'e.g. accounts@company.com' },
    ],
    to: (v) => [v.name, v.address],
    subject: (v, c) => `Confirmation of balance as on ${c.date(v.asOn)}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => {
      const fromYou = !String(v.side).startsWith('Due to');
      return P(
        `As part of our periodic reconciliation of accounts, we request you to confirm the balance in your account as on ${c.date(v.asOn)}.`,
        `As per our books of account, a balance of **${amt(c, v.balance)}** was ${fromYou ? 'due from you to us' : `due from us to you`} on that date.`,
        `Please compare this with your books and sign and return the confirmation slip below${v.replyBy ? ` by ${c.date(v.replyBy)}` : ' within 15 days'}${v.contact ? ` to ${v.contact}` : ''}. If the balance does not agree, please send us a statement of your account with the differences so that we can reconcile them.`,
        `If we do not hear from you${v.replyBy ? ' by that date' : ' within 15 days'}, we will take it that the balance is correct.`,
        'This request is for confirmation of the balance only and is not a demand for payment.',
      );
    },
    acceptance: (v, c) => {
      const fromYou = !String(v.side).startsWith('Due to');
      const company = (c && c.company && c.company.name) || 'you';
      return `To ${company}: We confirm that the balance of ${c ? amt(c, v.balance) : v.balance} as on ${c ? c.date(v.asOn) : v.asOn}, ${fromYou ? 'payable by us to you' : 'receivable by us from you'}, agrees with our books of account.

If it does not agree: the balance in our books is ____________________ (${fromYou ? 'payable / receivable' : 'receivable / payable'}), and a statement of differences is attached.`;
    },
  },
  {
    id: 'no-dues-certificate',
    category: 'payments',
    title: 'No Dues Certificate',
    description: 'Certifies that no amount is outstanding from a customer, supplier, contractor or tenant as on a date.',
    keywords: ['no dues', 'NDC', 'no outstanding certificate', 'clearance certificate'],
    layout: 'certificate',
    fields: [
      { key: 'name', label: 'Party name', required: true, placeholder: 'e.g. Sharma Traders' },
      { key: 'address', label: 'Party address' },
      { key: 'relation', label: 'Relationship', type: 'select', options: ['customer', 'supplier', 'contractor', 'tenant', 'dealer'], default: 'customer', half: true },
      { key: 'asOn', label: 'As on', type: 'date', required: true, half: true, default: (c) => c.today },
      { key: 'ref', label: 'Account / contract ref.', placeholder: 'e.g. Customer code C-0192 / Contract No. 22' },
      { key: 'purpose', label: 'Issued for (optional)', placeholder: 'e.g. closure of the account' },
    ],
    body: (v, c) => P(
      `This is to certify that there are no dues outstanding from **${v.name}**${v.address ? `, ${v.address},` : ''} to ${c.company.name} as on ${c.date(v.asOn)}${v.ref ? ` in respect of ${v.ref}` : ` in respect of transactions as our ${v.relation || 'customer'}`}.`,
      'All amounts payable up to that date have been received and the account stands settled in our books.',
      `This certificate is issued at the request of the party${v.purpose ? ` for ${v.purpose}` : ''}. It is based on our books of account as on the above date and is subject to any amount that may later be found due in respect of transactions not yet recorded or claims arising after that date.`,
    ),
  },
  {
    id: 'advance-payment-request',
    category: 'payments',
    title: 'Advance Payment Request',
    description: 'Requests an advance from a customer against an order or quotation before work starts or goods are produced.',
    keywords: ['advance request', 'down payment', 'mobilisation advance', 'booking amount'],
    layout: 'letter',
    fields: [
      ...recipient(),
      { key: 'ref', label: 'Order / quotation ref.', required: true, placeholder: 'e.g. your PO No. 778 dated 01/12/2026' },
      { key: 'orderValue', label: 'Order value', type: 'money', half: true },
      { key: 'advance', label: 'Advance requested', type: 'money', required: true, half: true },
      { key: 'payBy', label: 'Pay by', type: 'date', half: true },
      { key: 'purpose', label: 'Advance is needed to', placeholder: 'e.g. procure raw material and start production' },
      bankField,
    ],
    to: (v) => [v.name, v.address],
    subject: (v) => `Request for advance payment against ${v.ref}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `Thank you for your order ${v.ref}${v.orderValue ? ` for ${amt(c, v.orderValue)}` : ''}. As per the agreed terms, we request an advance payment of **${amt(c, v.advance)}**${v.payBy ? ` on or before ${c.date(v.payBy)}` : ''}${v.purpose ? `, which will enable us to ${v.purpose.replace(/\.$/, '')}` : ''}.`,
      'Work on the order will start on receipt of the advance, and the delivery schedule will be counted from that date. The advance will be adjusted against our invoice(s) for this order.',
      bankBlock(v),
      `On receipt, we will send you an advance receipt${c.taxLabel ? ` (with ${c.taxLabel} where applicable)` : ''}. Please share the payment reference once the transfer is made.`,
    ),
  },
  {
    id: 'refund-letter',
    category: 'payments',
    title: 'Refund Letter',
    description: 'Informs a customer that a refund has been processed, with the amount, reason, mode and transaction reference.',
    keywords: ['refund confirmation', 'money back', 'refund processed', 'return of advance'],
    layout: 'letter',
    fields: [
      ...recipient(),
      { key: 'amount', label: 'Refund amount', type: 'money', required: true, half: true },
      { key: 'refundDate', label: 'Refunded on', type: 'date', half: true, default: (c) => c.today },
      { key: 'ref', label: 'Against invoice / order', required: true, placeholder: 'e.g. Invoice INV-1042' },
      { key: 'reason', label: 'Reason', placeholder: 'e.g. return of 10 defective units' },
      { key: 'mode', label: 'Mode', type: 'select', options: ['Bank transfer', 'Cheque', 'Original payment method', 'UPI'], default: 'Bank transfer', half: true },
      { key: 'txnRef', label: 'Transaction / cheque ref.', half: true },
    ],
    to: (v) => [v.name, v.address],
    subject: (v) => `Refund against ${v.ref}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `We write to confirm that a refund of ${amt(c, v.amount)} against ${v.ref}${v.reason ? `, on account of ${v.reason.replace(/\.$/, '')},` : ''} has been processed${v.refundDate ? ` on ${c.date(v.refundDate)}` : ''}${v.mode ? ` by ${v.mode.toLowerCase()}` : ''}${v.txnRef ? ` (reference ${v.txnRef})` : ''}.`,
      v.mode === 'Original payment method' ? 'Depending on your bank or card provider, the amount may take a few working days to reflect in your account.' : 'Please allow a few working days for the amount to reflect in your account.',
      'If you do not receive the refund or have any question, please contact us with the reference above. We regret any inconvenience caused and hope to serve you again.',
    ),
  },
  {
    id: 'credit-note-intimation',
    category: 'payments',
    title: 'Credit Note Intimation Letter',
    description: 'Informs a customer that a credit note has been issued, the reason, and how it will be adjusted.',
    keywords: ['credit note', 'credit memo', 'price adjustment', 'sales return'],
    layout: 'letter',
    fields: [
      ...recipient(),
      { key: 'cnNo', label: 'Credit note no.', required: true, half: true },
      { key: 'cnDate', label: 'Credit note date', type: 'date', half: true, default: (c) => c.today },
      { key: 'amount', label: 'Credit amount', type: 'money', required: true, half: true },
      { key: 'invoiceNo', label: 'Against invoice no.', half: true },
      { key: 'reason', label: 'Reason', required: true, placeholder: 'e.g. return of 10 damaged cartons / rate difference' },
      { key: 'adjustment', label: 'Credit will be', type: 'select', options: ['adjusted against your outstanding invoices', 'adjusted against your next invoice', 'refunded to your bank account'], default: 'adjusted against your outstanding invoices' },
    ],
    to: (v) => [v.name, v.address],
    subject: (v) => `Credit Note No. ${v.cnNo}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `We have issued Credit Note No. ${v.cnNo}${dated(c, v.cnDate)} for ${amt(c, v.amount)} in your favour${v.invoiceNo ? ` against our invoice No. ${v.invoiceNo}` : ''}, towards ${v.reason.replace(/\.$/, '')}.`,
      `The credit will be ${v.adjustment || 'adjusted against your outstanding invoices'}.${c.taxLabel ? ` The credit note includes the corresponding ${c.taxLabel} adjustment where applicable; please make the matching entry in your books and tax records.` : ''}`,
      'A copy of the credit note is enclosed. Please contact us if you have any question.',
    ),
    enclosures: (v) => [`Credit Note No. ${v.cnNo}`],
  },
  {
    id: 'change-of-bank-account-intimation',
    category: 'payments',
    title: 'Change of Bank Account Intimation',
    description: 'Informs customers of new bank details for payments, with a clear request to verify by phone to prevent payment fraud.',
    keywords: ['new bank details', 'bank account change', 'change in bank mandate'],
    layout: 'letter',
    fields: [
      ...recipient('Customer / party name', 'e.g. Sharma Traders'),
      { key: 'effective', label: 'Effective from', type: 'date', required: true, half: true },
      { key: 'bankName', label: 'New bank & branch', required: true, half: true, placeholder: 'e.g. HDFC Bank, Andheri East' },
      { key: 'accountName', label: 'Account name', default: (c) => c.company.name },
      { key: 'accountNo', label: 'Account no. / IBAN', required: true, half: true },
      { key: 'code', label: 'IFSC / SWIFT / sort code / routing no.', half: true },
      { key: 'oldAccount', label: 'Old account (last 4 digits)', half: true },
      { key: 'phone', label: 'Phone for verification', type: 'phone', half: true, default: (c) => c.company.phone },
    ],
    to: (v) => [v.name, v.address],
    subject: () => 'Change in our bank account details',
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `Please note that with effect from ${c.date(v.effective)}, all payments to ${c.company.name} should be made to our new bank account given below.`,
      `| Particular | Details |\n${[
        ['Account name', v.accountName || c.company.name],
        ['Bank & branch', v.bankName],
        ['Account no. / IBAN', v.accountNo],
        ['IFSC / SWIFT / sort code', v.code],
      ].filter((r) => r[1]).map((r) => `| ${r[0]} | ${r[1]} |`).join('\n')}`,
      `${v.oldAccount ? `Our earlier account ending ${v.oldAccount}` : 'Our earlier account'} should not be used for payments after this date. Kindly update your vendor records accordingly.`,
      `**Important — please verify before paying.** To protect you against payment fraud, please confirm this change by telephone${v.phone ? ` on ${v.phone}` : ' on a number you already hold for us'} before making the first payment to the new account. Do not rely on contact details given in an email asking you to change our bank details. We will never ask you to change our bank details by email alone.`,
      'A cancelled cheque / bank confirmation letter for the new account is enclosed. Thank you for your cooperation.',
    ),
    enclosures: () => ['Cancelled cheque / bank confirmation of the new account'],
  },
  {
    id: 'tds-certificate-request',
    category: 'payments',
    title: 'Request for TDS / Withholding Tax Certificate',
    description: 'Asks a customer who deducted tax at source from your payments to issue the tax deduction / withholding certificate.',
    keywords: ['TDS certificate', 'Form 16A', 'withholding tax certificate', 'WHT certificate', 'tax deducted at source'],
    layout: 'letter',
    fields: [
      ...recipient('Customer name (deductor)', 'e.g. Green Leaf Foods Pvt Ltd'),
      { key: 'period', label: 'Period', required: true, placeholder: 'e.g. Quarter ending 30 September 2026' },
      { key: 'amount', label: 'Tax deducted (as per our records)', type: 'money', half: true },
      { key: 'taxNo', label: 'Our tax ID (PAN in India)', half: true, default: (c) => c.company.tax_id },
      { key: 'invoices', label: 'Invoices / payments concerned', type: 'textarea', placeholder: 'One per line' },
      { key: 'contact', label: 'Send certificate to', placeholder: 'e.g. accounts@company.com' },
    ],
    to: (v) => [v.name, v.address],
    subject: (v, c) => `Request for ${c.country === 'India' ? 'TDS certificate' : 'withholding tax certificate'} — ${v.period}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => {
      const india = c.country === 'India';
      const cert = india ? 'TDS certificate (Form 16A)' : 'withholding tax certificate';
      return P(
        `While making payments to ${c.company.name} for the period ${v.period}, you have deducted tax at source${v.amount ? ` amounting to ${amt(c, v.amount)}` : ''}. We request you to issue the ${cert} for this deduction so that we can claim credit for it in our tax return.`,
        v.invoices ? `The deduction relates to the following invoices / payments:\n${list(lines(v.invoices))}` : '',
        `${india ? 'Please also ensure that the TDS return has been filed with our correct PAN, so that the credit is reflected in our tax credit statement. ' : 'Please ensure that the deduction has been deposited with the tax authority under our correct tax identification number. '}${v.taxNo ? `Our ${india ? 'PAN' : 'tax identification number'} is ${v.taxNo}.` : ''}`,
        `Kindly send the certificate${v.contact ? ` to ${v.contact}` : ' to us'} at the earliest. Thank you for your cooperation.`,
      );
    },
  },
];
