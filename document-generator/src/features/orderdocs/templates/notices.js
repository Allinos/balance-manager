/**
 * Notices, circulars and internal memos. Format: SCHEMA.md in this folder.
 *
 * Memo layout: `to` gives the "To" line(s); `from` (extra, optional) gives the "From" line — the renderer may fall back
 * to the signatory/company when it does not read `from`.
 */

/** Join non-empty paragraphs with a blank line. */
const P = (...parts) => parts.filter((p) => p && String(p).trim()).join('\n\n');
const clean = (s) => String(s || '').trim().replace(/\.$/, '');

const AUDIENCE = { key: 'audience', label: 'To', default: 'All Employees', placeholder: 'e.g. All Employees, All Department Heads' };
const FROM = { key: 'from', label: 'From', default: 'Human Resources Department', placeholder: 'e.g. Administration' };

/** @type {import('./types').LetterTemplate[]} */
export default [
  // ------------------------------------------------------------------ General office notice
  {
    id: 'office-notice',
    category: 'notices',
    title: 'Office Notice (General)',
    description: 'A general notice for the notice board or email to all staff on any subject.',
    keywords: ['notice board', 'announcement', 'staff notice', 'general notice'],
    layout: 'memo',
    fields: [
      { ...AUDIENCE },
      { ...FROM },
      { key: 'topic', label: 'Subject', required: true, placeholder: 'e.g. Annual stock taking' },
      { key: 'message', label: 'Notice text', type: 'textarea', required: true, placeholder: 'Write the notice. A blank line starts a new paragraph.' },
      { key: 'points', label: 'Key points (optional)', type: 'textarea', placeholder: 'One per line' },
      { key: 'contact', label: 'For queries contact (optional)', placeholder: 'e.g. Ravi, Admin (ext. 204)' },
    ],
    to: (v) => [v.audience || 'All Employees'],
    from: (v) => v.from,
    subject: (v) => v.topic,
    body: (v, c) => P(
      v.message.trim(),
      v.points ? c.bullets(v.points) : '',
      v.contact ? `For any queries, please contact ${clean(v.contact)}.` : '',
    ),
  },

  // ------------------------------------------------------------------ Holiday notice
  {
    id: 'holiday-notice',
    category: 'notices',
    title: 'Holiday Notice',
    description: 'Announces that the office will remain closed on a holiday or festival, and when work resumes.',
    keywords: ['holiday', 'festival', 'office closed', 'public holiday', 'diwali', 'eid', 'christmas'],
    layout: 'memo',
    fields: [
      { ...AUDIENCE },
      { ...FROM },
      { key: 'occasion', label: 'Occasion', required: true, placeholder: 'e.g. Diwali' },
      { key: 'from_date', label: 'Holiday on / from', type: 'date', required: true, half: true },
      { key: 'to_date', label: 'Holiday to (if more than a day)', type: 'date', half: true },
      { key: 'resume', label: 'Office reopens on', type: 'date' },
      { key: 'note', label: 'Additional instructions (optional)', type: 'textarea', placeholder: 'e.g. Essential services team on duty as per roster' },
    ],
    to: (v) => [v.audience || 'All Employees'],
    from: (v) => v.from,
    subject: (v) => `Holiday on account of ${v.occasion}`,
    body: (v, c) => P(
      v.to_date
        ? `This is to inform all concerned that the office will remain closed from **${c.date(v.from_date)}** to **${c.date(v.to_date)}** on account of **${v.occasion}**.`
        : `This is to inform all concerned that the office will remain closed on **${c.date(v.from_date)}** on account of **${v.occasion}**.`,
      v.resume ? `The office will reopen and normal working will resume on **${c.date(v.resume)}**.` : 'Normal working will resume on the next working day.',
      'Please plan your work, deliveries and customer commitments accordingly and complete any urgent tasks before the holiday.',
      v.note ? v.note.trim() : '',
      `Wishing everyone a happy ${v.occasion}.`,
    ),
  },

  // ------------------------------------------------------------------ Office timing change
  {
    id: 'office-timing-circular',
    category: 'notices',
    title: 'Office Timing Change Circular',
    description: 'Informs staff of revised office hours or lunch break with the date the change takes effect.',
    keywords: ['office hours', 'working hours', 'timings', 'shift change', 'ramadan timings', 'summer timings'],
    layout: 'memo',
    fields: [
      { ...AUDIENCE },
      { ...FROM },
      { key: 'effective', label: 'Effective from', type: 'date', required: true },
      { key: 'until', label: 'Until (if temporary)', type: 'date' },
      { key: 'oldTiming', label: 'Current timings', placeholder: 'e.g. 9:30 am to 6:30 pm' },
      { key: 'newTiming', label: 'New timings', required: true, placeholder: 'e.g. 9:00 am to 6:00 pm' },
      { key: 'lunch', label: 'Lunch break (optional)', placeholder: 'e.g. 1:00 pm to 1:30 pm' },
      { key: 'reason', label: 'Reason (optional)', placeholder: 'e.g. to align with customer working hours' },
    ],
    to: (v) => [v.audience || 'All Employees'],
    from: (v) => v.from,
    subject: () => 'Change in office timings',
    body: (v, c) => P(
      `This is to inform all employees that the office timings are revised with effect from **${c.date(v.effective)}**${v.until ? ` until **${c.date(v.until)}**` : ''}${v.reason ? `, ${clean(v.reason)}` : ''}.`,
      [
        '| Schedule | Timings |',
        v.oldTiming ? `| Current | ${v.oldTiming} |` : '',
        `| Revised | ${v.newTiming} |`,
        v.lunch ? `| Lunch break | ${v.lunch} |` : '',
      ].filter(Boolean).join('\n'),
      v.until ? `Regular timings will resume from the next working day after ${c.date(v.until)}.` : '',
      'All employees are requested to follow the revised timings strictly. Attendance will be recorded accordingly. Department heads may contact the HR department for any team-specific arrangements.',
    ),
  },

  // ------------------------------------------------------------------ Meeting notice
  {
    id: 'meeting-notice',
    category: 'notices',
    title: 'Meeting Notice',
    description: 'Calls staff or a team to a meeting with date, time, venue and agenda.',
    keywords: ['meeting', 'agenda', 'staff meeting', 'review meeting', 'team meeting'],
    layout: 'memo',
    fields: [
      { ...AUDIENCE, default: 'All Department Heads' },
      { ...FROM, default: 'Office of the Managing Director' },
      { key: 'title', label: 'Meeting', required: true, placeholder: 'e.g. Monthly sales review meeting' },
      { key: 'date', label: 'Date', type: 'date', required: true, half: true },
      { key: 'time', label: 'Time', required: true, placeholder: 'e.g. 11:00 am', half: true },
      { key: 'venue', label: 'Venue / link', required: true, placeholder: 'e.g. Conference room, 2nd floor' },
      { key: 'agenda', label: 'Agenda', type: 'textarea', placeholder: 'One item per line' },
      { key: 'bring', label: 'Please bring / prepare (optional)', placeholder: 'e.g. department-wise sales figures' },
    ],
    to: (v) => [v.audience || 'All concerned'],
    from: (v) => v.from,
    subject: (v) => `Notice of meeting — ${v.title}`,
    body: (v, c) => P(
      `A **${v.title}** will be held as follows. All addressees are requested to attend.`,
      [`- **Date:** ${c.date(v.date)}`, `- **Time:** ${v.time}`, `- **Venue:** ${v.venue}`].join('\n'),
      v.agenda ? '## Agenda' : '',
      v.agenda ? v.agenda.split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => `${i + 1}. ${l.replace(/^\d+[.)]\s*/, '')}`).join('\n') : '',
      v.bring ? `Please come prepared with ${clean(v.bring)}.` : '',
      'Please be on time. If you are unable to attend, inform the undersigned in advance and nominate a representative.',
    ),
  },

  // ------------------------------------------------------------------ Policy update
  {
    id: 'policy-update-circular',
    category: 'notices',
    title: 'Policy Update Circular',
    description: 'Announces a new or revised company policy, its key changes and the date it takes effect.',
    keywords: ['policy change', 'new policy', 'hr policy', 'circular', 'rules'],
    layout: 'memo',
    fields: [
      { ...AUDIENCE },
      { ...FROM },
      { key: 'policy', label: 'Policy name', required: true, placeholder: 'e.g. Leave Policy' },
      { key: 'kind', label: 'Change', type: 'select', options: ['Revised', 'New'], default: 'Revised', half: true },
      { key: 'effective', label: 'Effective from', type: 'date', required: true, half: true },
      { key: 'changes', label: 'Key points / changes', type: 'textarea', required: true, placeholder: 'One per line' },
      { key: 'where', label: 'Full policy available at (optional)', placeholder: 'e.g. the HR shared folder' },
      { key: 'ackBy', label: 'Acknowledge by (optional)', type: 'date' },
    ],
    to: (v) => [v.audience || 'All Employees'],
    from: (v) => v.from,
    subject: (v) => `${v.kind === 'New' ? 'Introduction of' : 'Revision of'} ${v.policy}`,
    body: (v, c) => P(
      v.kind === 'New'
        ? `The management is pleased to introduce the **${v.policy}**, which will come into effect from **${c.date(v.effective)}**.`
        : `The **${v.policy}** has been revised by the management with effect from **${c.date(v.effective)}**. The revised policy replaces all earlier versions and instructions on the subject.`,
      'The key points are:',
      c.bullets(v.changes),
      v.where ? `The complete policy is available at ${clean(v.where)}. All employees are requested to read it carefully.` : 'All employees are requested to read the complete policy, available from the HR department.',
      v.ackBy ? `Please confirm that you have read and understood the policy by **${c.date(v.ackBy)}**.` : '',
      'For any clarification, please contact the HR department.',
    ),
  },

  // ------------------------------------------------------------------ Office relocation (letter)
  {
    id: 'office-relocation-notice',
    category: 'notices',
    title: 'Office Shifting / Relocation Notice',
    description: 'Letter informing customers, suppliers and associates that the office is moving to a new address.',
    keywords: ['change of address', 'office shifting', 'new address', 'relocation', 'moving'],
    layout: 'letter',
    fields: [
      { key: 'recipient', label: 'Addressed to', placeholder: 'e.g. M/s Sharma Traders (blank for all customers)' },
      { key: 'address', label: 'Recipient address', type: 'textarea' },
      { key: 'newAddress', label: 'New address', type: 'textarea', required: true },
      { key: 'effective', label: 'Effective from', type: 'date', required: true },
      { key: 'closedDays', label: 'Office closed for shifting (optional)', placeholder: 'e.g. 14 and 15 December' },
      { key: 'contact', label: 'Phone / email (if changed)', placeholder: 'e.g. +91 98200 00000, accounts@example.com' },
    ],
    to: (v) => (v.recipient ? [v.recipient, v.address] : ['To all our valued customers and business associates']),
    subject: () => 'Change of office address',
    salutation: (v) => (v.recipient ? 'Dear Sir/Madam,' : 'Dear Customer,'),
    body: (v, c) => P(
      `We are pleased to inform you that ${c.company.name} is moving to new premises. With effect from **${c.date(v.effective)}**, our office will function from the following address:`,
      `**${v.newAddress.split('\n').map((l) => l.trim()).filter(Boolean).join(', ')}**`,
      v.contact ? `Our updated contact details are: ${clean(v.contact)}.` : 'Our phone numbers and email addresses remain unchanged.',
      v.closedDays ? `To complete the move, our office will remain closed on ${clean(v.closedDays)}. We regret any inconvenience and will attend to all pending matters on priority once we reopen.` : '',
      'Kindly update your records and send all future correspondence, deliveries, purchase orders and invoices to the new address. Please also update our address in your vendor/customer master where applicable.',
      'We thank you for your continued support and look forward to welcoming you at our new office.',
    ),
    closing: 'Yours faithfully,',
  },

  // ------------------------------------------------------------------ Temporary closure (letter)
  {
    id: 'business-closure-notice',
    category: 'notices',
    title: 'Business Closure Notice (Temporary)',
    description: 'Informs customers and associates that the business will be temporarily closed, and how urgent matters will be handled.',
    keywords: ['temporary closure', 'shut down', 'office closed', 'annual maintenance', 'closed for renovation'],
    layout: 'letter',
    fields: [
      { key: 'recipient', label: 'Addressed to', placeholder: 'blank for all customers' },
      { key: 'from_date', label: 'Closed from', type: 'date', required: true, half: true },
      { key: 'to_date', label: 'Closed until', type: 'date', required: true, half: true },
      { key: 'reason', label: 'Reason', placeholder: 'e.g. annual maintenance of the factory' },
      { key: 'reopen', label: 'Reopening on', type: 'date' },
      { key: 'urgent', label: 'For urgent matters contact (optional)', placeholder: 'e.g. Mr. Iqbal, +91 98000 00000' },
      { key: 'orders', label: 'Orders and dispatches (optional)', type: 'textarea', placeholder: 'e.g. Orders received after 10 Dec will be dispatched after reopening.' },
    ],
    to: (v) => (v.recipient ? [v.recipient] : ['To all our customers and business associates']),
    subject: () => 'Temporary closure of business',
    salutation: (v) => (v.recipient ? 'Dear Sir/Madam,' : 'Dear Customer,'),
    body: (v, c) => P(
      `Please note that ${c.company.name} will remain temporarily closed from **${c.date(v.from_date)}** to **${c.date(v.to_date)}**${v.reason ? ` due to ${clean(v.reason)}` : ''}.`,
      v.reopen ? `We will reopen on **${c.date(v.reopen)}**, and normal business will resume from that day.` : 'Normal business will resume on the next working day after this period.',
      v.orders ? v.orders.trim() : 'Orders and enquiries received during this period will be taken up on priority once we reopen.',
      v.urgent ? `For any urgent matter during the closure, please contact ${clean(v.urgent)}.` : '',
      'We apologise for any inconvenience and thank you for your understanding and continued support.',
    ),
    closing: 'Yours faithfully,',
  },

  // ------------------------------------------------------------------ Price revision circular (letter)
  {
    id: 'price-revision-circular',
    category: 'notices',
    title: 'Price Revision Circular to Dealers',
    description: 'Informs dealers and distributors of a price revision, the effective date and how pending orders will be treated.',
    keywords: ['price increase', 'rate revision', 'price list', 'dealers', 'distributors', 'trade circular'],
    layout: 'letter',
    fields: [
      { key: 'recipient', label: 'Addressed to', default: 'All Dealers and Distributors' },
      { key: 'effective', label: 'New prices effective from', type: 'date', required: true },
      { key: 'change', label: 'Revision', required: true, placeholder: 'e.g. an increase of 5% on all products' },
      { key: 'reason', label: 'Reason (optional)', placeholder: 'e.g. the steep rise in raw material and freight costs' },
      { key: 'items', label: 'Item-wise changes (optional)', type: 'textarea', placeholder: 'One per line: item = old price → new price' },
      { key: 'pending', label: 'Orders at old prices accepted until', type: 'date' },
    ],
    to: (v) => [v.recipient || 'All Dealers and Distributors'],
    subject: () => 'Revision of prices',
    salutation: () => 'Dear Business Partner,',
    body: (v, c) => {
      const items = String(v.items || '').split('\n').map((l) => l.trim()).filter(Boolean);
      const parsed = items.map((l) => {
        const m = l.match(/^(.*?)\s*[=:]\s*(.*?)\s*(?:→|->|to)\s*(.*)$/);
        return m ? [m[1], m[2], m[3]] : null;
      });
      const table = items.length && parsed.every(Boolean)
        ? ['| Item | Old price | New price |', ...parsed.map(([a, b, d]) => `| ${a} | ${b} | ${d} |`)].join('\n')
        : (items.length ? c.bullets(v.items) : '');
      return P(
        `We thank you for your continued association with ${c.company.name}.`,
        `${v.reason ? `Owing to ${clean(v.reason)}, we` : 'We'} have been compelled to revise our prices. With effect from **${c.date(v.effective)}**, our prices will be revised by **${clean(v.change)}**.`,
        table,
        v.items ? '' : 'The revised price list is enclosed.',
        v.pending
          ? `Orders received and confirmed on or before **${c.date(v.pending)}** will be supplied at the existing prices. All orders after that date will be billed at the revised prices.`
          : `All orders received on or after ${c.date(v.effective)} will be billed at the revised prices.`,
        `Prices are exclusive of ${c.taxLabel} and other applicable taxes, which will be charged as applicable. All other terms of trade remain unchanged.`,
        'We have tried to keep the revision to the minimum and seek your understanding and continued support.',
      );
    },
    closing: 'Yours faithfully,',
    enclosures: (v) => (v.items ? [] : ['Revised price list']),
  },

  // ------------------------------------------------------------------ Dress code / conduct
  {
    id: 'dress-code-notice',
    category: 'notices',
    title: 'Dress Code / Conduct Notice',
    description: 'Reminds staff of the dress code and workplace conduct rules, with effect from a given date.',
    keywords: ['dress code', 'uniform', 'discipline', 'code of conduct', 'office decorum', 'grooming'],
    layout: 'memo',
    fields: [
      { ...AUDIENCE },
      { ...FROM },
      { key: 'kind', label: 'Notice about', type: 'select', options: ['Dress code', 'Workplace conduct', 'Dress code and conduct'], default: 'Dress code' },
      { key: 'effective', label: 'Effective from', type: 'date', default: (c) => c.today },
      { key: 'rules', label: 'Rules', type: 'textarea', required: true, placeholder: 'One per line, e.g.\nFormal wear Monday to Thursday\nSmart casuals on Friday\nID card to be worn at all times' },
      { key: 'reason', label: 'Background (optional)', placeholder: 'e.g. it has been observed that some employees are not wearing ID cards' },
    ],
    to: (v) => [v.audience || 'All Employees'],
    from: (v) => v.from,
    subject: (v) => (v.kind || 'Dress code'),
    body: (v, c) => {
      const what = (v.kind || 'Dress code').toLowerCase();
      return P(
        v.reason ? `${clean(v.reason).replace(/^./, (x) => x.toUpperCase())}.` : '',
        `To maintain a professional work environment, all employees are required to follow the ${what} guidelines below${v.effective ? ` with effect from **${c.date(v.effective)}**` : ''}:`,
        c.bullets(v.rules),
        'Department heads are requested to ensure compliance within their teams. Non-compliance will be viewed seriously and may lead to action as per company policy.',
        'We count on everyone’s cooperation.',
      );
    },
  },

  // ------------------------------------------------------------------ Internal memo
  {
    id: 'internal-memo',
    category: 'notices',
    title: 'Internal Memo',
    description: 'A short internal memorandum from one department or person to another, with an optional action and deadline.',
    keywords: ['memo', 'memorandum', 'inter-office', 'internal communication'],
    layout: 'memo',
    fields: [
      { key: 'audience', label: 'To', required: true, placeholder: 'e.g. Accounts Department' },
      { key: 'from', label: 'From', required: true, placeholder: 'e.g. Sales Department' },
      { key: 'cc', label: 'Cc (optional)', placeholder: 'e.g. General Manager' },
      { key: 'topic', label: 'Subject', required: true },
      { key: 'message', label: 'Message', type: 'textarea', required: true },
      { key: 'action', label: 'Action required (optional)', placeholder: 'e.g. share the pending invoice list' },
      { key: 'deadline', label: 'By', type: 'date' },
    ],
    to: (v) => [v.audience],
    from: (v) => v.from,
    subject: (v) => v.topic,
    body: (v, c) => P(
      v.message.trim(),
      v.action
        ? `**Action required:** Please ${clean(v.action).replace(/^please\s+/i, '')}${v.deadline ? ` by **${c.date(v.deadline)}**` : ''}.`
        : (v.deadline ? `Please respond by **${c.date(v.deadline)}**.` : ''),
    ),
    cc: (v) => (v.cc ? v.cc.split(/[,\n]/).map((s) => s.trim()).filter(Boolean) : []),
  },
];
