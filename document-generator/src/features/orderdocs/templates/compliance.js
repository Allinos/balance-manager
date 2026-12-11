/**
 * Bank, tax and declaration letters. Format: SCHEMA.md in this folder.
 */

const P = (...parts) => parts.filter((p) => p && String(p).trim()).join('\n\n');
const lines = (t) => String(t || '').split('\n').map((s) => s.trim()).filter(Boolean);
const num = (t) => lines(t).map((l, i) => `${i + 1}. ${l.replace(/^(?:[-*•]\s+|\d+[.)]\s+)/, '')}`).join('\n');
const list = (items) => items.filter(Boolean).map((l) => `- ${l}`).join('\n');
const amt = (c, x) => (x ? c.money(x) : '');
const stop = (s) => lines(s).join(', ').replace(/[.\s]+$/, '');
const cap = (s) => String(s || '').replace(/^./, (m) => m.toUpperCase());
const taxId = (c) => c.company.gstin || c.company.tax_id || '';

const bankFields = [
  { key: 'bankName', label: 'Bank name', required: true, half: true, placeholder: 'e.g. State Bank of India' },
  { key: 'branch', label: 'Branch', required: true, half: true, placeholder: 'e.g. Andheri East branch' },
];
const accountField = { key: 'accountNo', label: 'Account no.', required: true, half: true };
const toBank = (v) => ['The Branch Manager', v.bankName, v.branch];
const modeOptions = ['Singly', 'Any one of the authorised signatories singly', 'Any two of the authorised signatories jointly', 'All authorised signatories jointly'];

/** @type {import('./types').LetterTemplate[]} */
export default [
  {
    id: 'bank-current-account-opening-letter',
    category: 'compliance',
    title: 'Letter to Bank — Current Account Opening',
    description: 'Covering letter to a bank for opening a current account, with signatories, mode of operation and documents enclosed.',
    keywords: ['current account opening', 'bank account opening letter', 'new account request'],
    layout: 'letter',
    fields: [
      ...bankFields,
      { key: 'constitution', label: 'Business constitution', type: 'select', options: ['Proprietorship', 'Partnership firm', 'LLP', 'Private limited company', 'Public limited company', 'Trust / Society', 'Other'], default: 'Private limited company' },
      { key: 'signatories', label: 'Authorised signatories', type: 'textarea', required: true, placeholder: 'One per line: name — designation' },
      { key: 'mode', label: 'Mode of operation', type: 'select', options: modeOptions, default: 'Any one of the authorised signatories singly' },
      { key: 'facilities', label: 'Facilities required', placeholder: 'e.g. cheque book, internet banking, debit card' },
      { key: 'docs', label: 'Documents enclosed', type: 'textarea', placeholder: 'One per line, e.g. Certificate of incorporation' },
    ],
    to: toBank,
    subject: () => 'Request to open a current account',
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `We, ${c.company.name}${v.constitution && v.constitution !== 'Other' ? `, a ${v.constitution.toLowerCase()}` : ''}${c.company.address ? ` having our office at ${c.company.address}` : ''}, request you to open a current account in the name of the business at your branch.`,
      `The account will be operated by the following authorised signatories:\n${num(v.signatories)}`,
      `Mode of operation: ${v.mode || 'Any one of the authorised signatories singly'}.`,
      v.facilities ? `We also request the following facilities: ${stop(v.facilities)}.` : '',
      `The duly filled account opening form, KYC documents of the business and of the signatories${v.constitution && /company|LLP/i.test(v.constitution) ? ', and a certified copy of the resolution authorising the opening of the account' : ''} are enclosed. We will be glad to provide any further documents you may need.`,
      'Kindly open the account at the earliest and arrange to send us the account details.',
    ),
    enclosures: (v) => (lines(v.docs).length ? lines(v.docs) : ['Account opening form', 'KYC documents of the business and signatories']),
    closing: 'Yours faithfully,',
  },
  {
    id: 'bank-change-authorised-signatory',
    category: 'compliance',
    title: 'Letter to Bank — Change of Authorised Signatory',
    description: 'Asks the bank to add or remove authorised signatories on the business account and update the mode of operation.',
    keywords: ['change of signatory', 'add signatory', 'delete signatory', 'bank mandate change'],
    layout: 'letter',
    fields: [
      ...bankFields,
      accountField,
      { key: 'effective', label: 'Effective from', type: 'date', half: true },
      { key: 'add', label: 'Signatories to be added', type: 'textarea', placeholder: 'One per line: name — designation' },
      { key: 'remove', label: 'Signatories to be removed', type: 'textarea', placeholder: 'One per line: name — designation' },
      { key: 'mode', label: 'Revised mode of operation', type: 'select', options: ['No change', ...modeOptions], default: 'No change' },
      { key: 'resolutionDate', label: 'Resolution / authority dated', type: 'date' },
    ],
    to: toBank,
    subject: (v) => `Change of authorised signatories — current account No. ${v.accountNo}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `We request you to update the authorised signatories for our account No. ${v.accountNo} in the name of ${c.company.name}${v.effective ? ` with effect from ${c.date(v.effective)}` : ''}${v.resolutionDate ? `, as approved by resolution / authority dated ${c.date(v.resolutionDate)}` : ''}.`,
      v.add ? `**Signatories to be added**\n${num(v.add)}` : '',
      v.remove ? `**Signatories to be removed**\n${num(v.remove)}\n\nPlease do not honour any cheque or instruction signed by the above person(s) after the effective date.` : '',
      v.mode && v.mode !== 'No change' ? `The account will now be operated as follows: ${v.mode}.` : 'The mode of operation of the account remains unchanged.',
      'The certified resolution / authority letter, KYC documents and specimen signatures of the new signatories are enclosed. Kindly acknowledge and confirm once the change is effected.',
    ),
    enclosures: (v) => [
      'Certified copy of resolution / authority letter',
      v.add ? 'KYC documents and specimen signature cards of new signatories' : '',
    ].filter(Boolean),
    closing: 'Yours faithfully,',
  },
  {
    id: 'bank-statement-balance-certificate-request',
    category: 'compliance',
    title: 'Letter to Bank — Statement / Balance Certificate',
    description: 'Requests an account statement, balance certificate or interest certificate from the bank for a period or date.',
    keywords: ['bank statement request', 'balance certificate', 'interest certificate', 'solvency'],
    layout: 'letter',
    fields: [
      ...bankFields,
      accountField,
      { key: 'docType', label: 'Document required', type: 'select', options: ['Account statement', 'Balance certificate', 'Account statement and balance certificate', 'Interest certificate'], default: 'Account statement', half: true },
      { key: 'from', label: 'Period from', type: 'date', half: true },
      { key: 'to', label: 'Period to / balance as on', type: 'date', half: true },
      { key: 'purpose', label: 'Purpose', placeholder: 'e.g. statutory audit for FY 2025-26' },
      { key: 'copies', label: 'Copies / format', placeholder: 'e.g. one signed and stamped copy' },
    ],
    to: toBank,
    subject: (v) => `Request for ${(v.docType || 'Account statement').toLowerCase()} — account No. ${v.accountNo}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => {
      const doc = (v.docType || 'Account statement').toLowerCase();
      const period = v.from && v.to ? ` for the period from ${c.date(v.from)} to ${c.date(v.to)}` : v.to ? ` as on ${c.date(v.to)}` : v.from ? ` from ${c.date(v.from)}` : '';
      return P(
        `We request you to issue the ${doc}${period} for our account No. ${v.accountNo} maintained with your branch in the name of ${c.company.name}${v.purpose ? `. It is required for ${stop(v.purpose)}` : ''}.`,
        v.copies ? `Please provide ${stop(v.copies)}.` : 'Please provide a signed and stamped copy.',
        'You may debit the applicable charges to the above account. Kindly hand over the document to our authorised representative or send it to our registered address.',
      );
    },
    closing: 'Yours faithfully,',
  },
  {
    id: 'bank-stop-payment-cheque',
    category: 'compliance',
    title: 'Letter to Bank — Stop Payment of Cheque',
    description: 'Instructs the bank to stop payment of a cheque (or a range of cheques) that is lost, stolen or issued in error.',
    keywords: ['stop payment', 'cheque lost', 'stop cheque', 'cancel cheque'],
    layout: 'letter',
    fields: [
      ...bankFields,
      accountField,
      { key: 'chequeNo', label: 'Cheque no(s).', required: true, half: true, placeholder: 'e.g. 004512 or 004512–004520' },
      { key: 'chequeDate', label: 'Cheque date', type: 'date', half: true },
      { key: 'amount', label: 'Amount', type: 'money', half: true },
      { key: 'payee', label: 'Payee', half: true },
      { key: 'reason', label: 'Reason', type: 'select', options: ['Cheque lost', 'Cheque stolen', 'Cheque damaged or mutilated', 'Cheque issued in error', 'Dispute with payee', 'Not received by payee'], default: 'Cheque lost' },
    ],
    to: toBank,
    subject: (v) => `Stop payment of cheque No. ${v.chequeNo} — account No. ${v.accountNo}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `We request you to stop payment of the following cheque(s) drawn on our account No. ${v.accountNo} in the name of ${c.company.name}, with immediate effect:`,
      list([
        `Cheque no(s).: ${v.chequeNo}`,
        v.chequeDate && `Cheque date: ${c.date(v.chequeDate)}`,
        v.amount && `Amount: ${amt(c, v.amount)}`,
        v.payee && `Payee: ${v.payee}`,
        v.reason && `Reason: ${v.reason}`,
      ]),
      'Please confirm that the cheque(s) have not already been paid and that the stop-payment instruction has been recorded. You may debit the applicable charges to our account.',
      'This instruction will remain in force until revoked by us in writing.',
    ),
    closing: 'Yours faithfully,',
  },
  {
    id: 'tax-authorised-signatory-letter',
    category: 'compliance',
    title: 'Authorised Signatory Letter (Tax Registration)',
    description: 'Letter of authorisation appointing a person as authorised signatory for tax registration, returns and proceedings (the GST “Letter of Authorisation” in India), with acceptance.',
    keywords: ['letter of authorisation', 'GST authorised signatory', 'VAT authorised signatory', 'authorization letter for GST', 'tax registration'],
    layout: 'letter',
    fields: [
      { key: 'person', label: 'Authorised signatory', required: true, placeholder: 'e.g. Rahul Verma' },
      { key: 'gender', label: 'Refer to as', type: 'select', options: ['Mr.', 'Ms.', 'Mx.'], default: 'Mr.', half: true },
      { key: 'designation', label: 'Designation', half: true, placeholder: 'e.g. Director / Partner / Manager' },
      { key: 'idNo', label: 'ID no. of signatory (PAN in India)', half: true },
      { key: 'businessTaxId', label: 'Business tax ID (GSTIN / TRN / VAT no.)', half: true, default: taxId, placeholder: 'Leave blank if not yet registered' },
      { key: 'office', label: 'Addressed to', placeholder: 'e.g. The Proper Officer / The Tax Officer, Ward 12' },
      { key: 'owners', label: 'Proprietor / partners / directors signing', type: 'textarea', placeholder: 'One per line: name — designation' },
    ],
    to: (v, c) => [v.office || (c.country === 'India' ? 'The Proper Officer' : 'The Tax Officer'), `${c.taxLabel || 'Tax'} Department`],
    subject: (v, c) => `Letter of authorisation for authorised signatory — ${c.taxLabel || 'tax'} registration`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => {
      const who = `${v.gender || ''} ${v.person}`.trim();
      const tax = c.taxLabel || 'tax';
      const g = v.gender || 'Mx.';
      return P(
        `We, the undersigned${v.owners ? ' (listed below)' : ''}, being the proprietor / partners / directors of ${c.company.name}${v.businessTaxId ? ` (${c.taxIdLabel || 'tax ID'}: ${v.businessTaxId})` : ''}${c.company.address ? `, ${c.company.address}` : ''}, hereby solemnly declare and authorise ${who}${v.designation ? `, ${v.designation},` : ''}${v.idNo ? ` (ID / PAN: ${v.idNo})` : ''} to act as our authorised signatory for all matters relating to ${tax}.`,
        v.owners ? num(v.owners) : '',
        `${cap(c.subject(g))} is authorised on our behalf to:\n${list([
          `apply for ${tax} registration and for amendment or cancellation of the registration`,
          'sign and file returns, statements, declarations and other documents, including electronically',
          `appear before the ${tax} authorities and make submissions, replies and applications`,
          'receive notices and orders and do all acts incidental to the above',
        ])}`,
        `All acts done by ${c.pronoun(g)} in this capacity will be binding on the business. This authorisation remains in force until revoked in writing.`,
      );
    },
    acceptance: (v) => `I, ${`${v.gender || ''} ${v.person}`.trim()}, accept the above appointment as authorised signatory and undertake to act within its scope.`,
    closing: 'Yours faithfully,',
  },
  {
    id: 'property-owner-noc',
    category: 'compliance',
    title: 'NOC from Property Owner for Business Premises',
    description: 'No-objection certificate from the owner allowing the business to use the premises as its place of business and for registrations. Print on plain paper if the owner is not your company.',
    keywords: ['NOC', 'no objection certificate', 'landlord NOC', 'consent letter for GST', 'premises NOC'],
    layout: 'certificate',
    fields: [
      { key: 'ownerName', label: 'Owner name', required: true, placeholder: 'e.g. Suresh Patil' },
      { key: 'ownerAddress', label: 'Owner address', type: 'textarea' },
      { key: 'premises', label: 'Premises address', type: 'textarea', required: true },
      { key: 'business', label: 'Business allowed to use', required: true, default: (c) => c.company.name },
      { key: 'basis', label: 'Basis of occupation', type: 'select', options: ['on rent', 'on lease', 'free of rent, with my consent'], default: 'on rent', half: true },
      { key: 'since', label: 'Occupied since', type: 'date', half: true },
      { key: 'relation', label: 'Relation with owner (if any)', placeholder: 'e.g. proprietor is my son' },
    ],
    salutation: () => 'To whom it may concern',
    body: (v, c) => P(
      `I / We, **${v.ownerName}**${v.ownerAddress ? `, residing at ${stop(v.ownerAddress)},` : ''} am / are the lawful owner(s) of the premises situated at ${stop(v.premises)}.`,
      `I / We have permitted ${v.business} to use the said premises ${v.basis || 'on rent'}${v.since ? ` from ${c.date(v.since)}` : ''}${v.relation ? ` (${stop(v.relation)})` : ''}, and have no objection to the premises being used as its place of business.`,
      `I / We also have no objection to the business registering this address as its principal / additional place of business for ${c.taxLabel ? `${c.taxLabel} registration and ` : ''}other licences and registrations required by law.`,
      'This certificate does not create any right of ownership, tenancy or other interest in the premises beyond the arrangement stated above.',
    ),
    signatory: (v) => ({ name: v.ownerName, title: 'Owner of the premises' }),
    enclosures: (v) => ['Proof of ownership (property tax receipt / electricity bill / sale deed)', v.basis !== 'free of rent, with my consent' ? 'Copy of rent / lease agreement' : '', 'ID proof of owner'].filter(Boolean),
  },
  {
    id: 'self-declaration-undertaking',
    category: 'compliance',
    title: 'Self-Declaration / Undertaking',
    description: 'General self-declaration or undertaking by the business, with your own numbered statements and a truthfulness clause.',
    keywords: ['undertaking', 'self declaration', 'declaration letter', 'affidavit format'],
    layout: 'certificate',
    fields: [
      { key: 'declarant', label: 'Declarant name', required: true, placeholder: 'e.g. Rahul Verma' },
      { key: 'designation', label: 'Designation', half: true, placeholder: 'e.g. Director' },
      { key: 'type', label: 'Document type', type: 'select', options: ['Declaration', 'Undertaking', 'Declaration and undertaking'], default: 'Declaration', half: true },
      { key: 'addressedTo', label: 'Submitted to (optional)', placeholder: 'e.g. The Municipal Commissioner' },
      { key: 'purpose', label: 'In connection with', placeholder: 'e.g. our application for a trade licence' },
      { key: 'statements', label: 'Statements', type: 'textarea', required: true, placeholder: 'One per line, e.g. The business does not employ any child labour.' },
      { key: 'place', label: 'Place', half: true },
    ],
    to: (v) => [v.addressedTo],
    salutation: () => 'To whom it may concern',
    body: (v, c) => {
      const verb = { Declaration: 'declare', Undertaking: 'undertake', 'Declaration and undertaking': 'declare and undertake' }[v.type] || 'declare';
      return P(
        `I, **${v.declarant}**${v.designation ? `, ${v.designation} of` : ', on behalf of'} ${c.company.name}${c.company.address ? `, ${c.company.address}` : ''}, do hereby solemnly ${verb}${v.purpose ? `, in connection with ${stop(v.purpose)},` : ''} that:`,
        num(v.statements),
        'I further declare that the above is true and correct to the best of my knowledge and belief, that nothing material has been concealed, and that I am duly authorised to make this declaration on behalf of the business. I understand that I will be responsible for any consequence of an incorrect statement.',
        v.place ? `Place: ${v.place}` : '',
      );
    },
    signatory: (v) => ({ name: v.declarant, title: v.designation || 'Authorised Signatory' }),
  },
  {
    id: 'board-resolution-certified-copy',
    category: 'compliance',
    title: 'Board Resolution — Certified True Copy',
    description: 'Certified true copy of a board resolution for opening a bank account or authorising a director / officer.',
    keywords: ['board resolution', 'certified true copy', 'CTC', 'resolution for bank account', 'directors resolution'],
    layout: 'certificate',
    fields: [
      { key: 'purpose', label: 'Resolution for', type: 'select', options: ['Opening a bank account', 'Authorising a director / officer'], default: 'Opening a bank account' },
      { key: 'meetingDate', label: 'Board meeting date', type: 'date', required: true, half: true },
      { key: 'venue', label: 'Meeting held at', half: true, placeholder: 'e.g. the registered office' },
      { key: 'bank', label: 'Bank and branch', placeholder: 'e.g. State Bank of India, Andheri East branch' },
      { key: 'persons', label: 'Authorised persons', type: 'textarea', required: true, placeholder: 'One per line: name — designation' },
      { key: 'mode', label: 'Mode of operation (bank account)', type: 'select', options: modeOptions, default: 'Any one of the authorised signatories singly' },
      { key: 'matter', label: 'Authorised to (director / officer)', placeholder: 'e.g. sign and submit applications for trade licence renewal and represent the company before the authorities' },
    ],
    body: (v, c) => {
      const bank = v.purpose !== 'Authorising a director / officer';
      const head = `**CERTIFIED TRUE COPY OF THE RESOLUTION PASSED BY THE BOARD OF DIRECTORS OF ${c.company.name.toUpperCase()} AT ITS MEETING HELD ON ${c.date(v.meetingDate)}${v.venue ? ` AT ${stop(v.venue).toUpperCase()}` : ''}**`;
      const resolutions = bank
        ? [
          `**RESOLVED THAT** a current account be opened in the name of the Company with ${v.bank ? stop(v.bank) : 'the bank'}, and that the bank be and is hereby authorised to honour cheques, bills of exchange, promissory notes and other instruments and instructions signed, drawn, accepted or made on behalf of the Company by the following authorised signatories:`,
          num(v.persons),
          `**RESOLVED FURTHER THAT** the account be operated by ${(v.mode || 'Any one of the authorised signatories singly').replace(/^./, (m) => m.toLowerCase())}, and that the above persons be authorised to sign the account opening form, give instructions for internet banking and do all acts necessary to give effect to this resolution.`,
          `**RESOLVED FURTHER THAT** the bank's standard form of resolution be adopted, and a certified copy of this resolution be furnished to the bank, which shall be entitled to rely on it until it receives written notice of any change.`,
        ]
        : [
          `**RESOLVED THAT** the following person(s) be and are hereby authorised on behalf of the Company:`,
          num(v.persons),
          `to ${v.matter ? stop(v.matter) : 'sign, execute and submit such documents and represent the Company in such matters as may be required'}.`,
          '**RESOLVED FURTHER THAT** acts done by the above person(s) within this authority shall be binding on the Company, and a certified copy of this resolution be furnished to whomsoever it may concern.',
        ];
      return P(head, ...resolutions, '**Certified true copy**');
    },
    signatory: (v) => ({ name: v.signName, title: v.signTitle && v.signTitle !== 'Authorised Signatory' ? v.signTitle : 'Director' }),
  },
  {
    id: 'tax-registration-non-applicability-declaration',
    category: 'compliance',
    title: 'Declaration of Non-Applicability of Tax Registration',
    description: 'Declaration to a customer that the business is not registered for GST / VAT because its turnover is below the registration threshold or its supplies are exempt.',
    keywords: ['GST non-registration declaration', 'unregistered dealer declaration', 'VAT non-registration', 'turnover below threshold'],
    layout: 'letter',
    fields: [
      { key: 'name', label: 'Customer name', required: true, placeholder: 'e.g. Green Leaf Foods Pvt Ltd' },
      { key: 'address', label: 'Customer address', type: 'textarea' },
      { key: 'period', label: 'Financial year / period', required: true, placeholder: 'e.g. FY 2026-27' },
      { key: 'reason', label: 'Reason', type: 'select', options: ['turnover below the registration threshold', 'only exempt / non-taxable supplies'], default: 'turnover below the registration threshold' },
      { key: 'idNo', label: 'Business ID (PAN in India)', half: true, default: (c) => c.company.tax_id },
      { key: 'declarant', label: 'Declarant (proprietor / partner)', half: true },
    ],
    to: (v) => [v.name, v.address],
    subject: (v, c) => `Declaration of non-registration under ${c.taxLabel || 'tax'} — ${v.period}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => {
      const tax = c.taxLabel || 'indirect tax';
      const below = !String(v.reason).startsWith('only');
      return P(
        `I / We${v.declarant ? `, ${v.declarant},` : ''} on behalf of ${c.company.name}${v.idNo ? ` (ID / PAN: ${v.idNo})` : ''}${c.company.address ? `, ${c.company.address}` : ''}, hereby declare that we are not registered under the ${tax} law and do not hold a ${c.taxIdLabel || 'tax registration number'}.`,
        below
          ? `Our aggregate turnover for ${v.period} is, and is expected to remain, below the threshold limit prescribed for compulsory registration under the applicable ${tax} law. We are therefore not liable to register and do not charge ${tax} on our invoices.`
          : `We deal only in supplies that are exempt from or outside the scope of ${tax}, and are therefore not liable to register for ${v.period}. We do not charge ${tax} on our invoices.`,
        `We undertake to obtain registration and inform you immediately if we become liable to register, and to furnish our ${c.taxIdLabel || 'registration number'} thereafter. We shall be responsible for any tax, interest or penalty arising from an incorrect declaration.`,
      );
    },
    signatory: (v) => ({ name: v.declarant || v.signName, title: v.signTitle || 'Proprietor / Authorised Signatory' }),
  },
  {
    id: 'tax-office-change-of-business-details',
    category: 'compliance',
    title: 'Letter to Tax Office — Change in Business Details',
    description: 'Informs the tax office of a change in address, name, contact details, partners / directors or authorised signatory.',
    keywords: ['amendment of registration', 'change of address tax', 'GST amendment letter', 'VAT change of details'],
    layout: 'letter',
    fields: [
      { key: 'office', label: 'Tax office / officer', required: true, placeholder: 'e.g. The Assistant Commissioner, Ward 12, Pune' },
      { key: 'regNo', label: 'Registration no.', half: true, default: taxId },
      { key: 'effective', label: 'Change effective from', type: 'date', required: true, half: true },
      { key: 'change', label: 'Nature of change', type: 'select', options: ['Change of principal place of business', 'Addition of place of business', 'Change of business name', 'Change of contact details', 'Change in partners / directors', 'Change of authorised signatory', 'Other'], default: 'Change of principal place of business' },
      { key: 'old', label: 'Existing details', type: 'textarea' },
      { key: 'new', label: 'New details', type: 'textarea', required: true },
      { key: 'docs', label: 'Documents enclosed', type: 'textarea', placeholder: 'One per line' },
    ],
    to: (v) => [v.office],
    subject: (v, c) => `Intimation of ${(v.change || 'change in business details').toLowerCase()}${v.regNo ? ` — ${c.taxIdLabel || 'Registration no.'} ${v.regNo}` : ''}`,
    salutation: () => 'Dear Sir / Madam,',
    body: (v, c) => P(
      `We, ${c.company.name}${v.regNo ? `, registered under ${c.taxLabel || 'the tax law'} with ${c.taxIdLabel || 'registration no.'} ${v.regNo},` : ''} wish to inform you of the following change in our business details with effect from ${c.date(v.effective)}.`,
      `**Nature of change:** ${v.change || 'Change in business details'}`,
      v.old ? `**Existing details**\n${v.old}` : '',
      `**New details**\n${v.new}`,
      'Where an amendment of registration is required to be filed online, we have filed / will file it within the time allowed. Supporting documents are enclosed. Kindly take the above on record and update your records accordingly.',
    ),
    enclosures: (v) => lines(v.docs),
    closing: 'Yours faithfully,',
  },
];
