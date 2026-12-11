/**
 * Agreements (layout 'agreement'). Format: SCHEMA.md in this folder.
 * Plain-language starting points for small businesses — always reviewed by a lawyer before signing.
 */

const P = (...parts) => parts.filter((p) => p && String(p).trim()).join('\n\n');
const lines = (t) => String(t || '').split('\n').map((s) => s.trim()).filter(Boolean);
const list = (items) => items.filter(Boolean).map((l) => `- ${l}`).join('\n');
const amt = (c, x) => (x ? c.money(x) : '');
const stop = (s) => lines(s).join(', ').replace(/[.\s]+$/, '');
const n = (x, d) => (String(x || '').trim() || String(d));

/** Numbered sections: [[title, text], …] → "## 1. Title\n\ntext". Falsy entries are skipped. */
const sections = (items) => items.filter(Boolean).map(([t, b], i) => `## ${i + 1}. ${t}\n\n${b}`).join('\n\n');
const agreement = (intro, items) => P(
  intro,
  sections(items),
  'IN WITNESS WHEREOF, the Parties have signed this Agreement on the date first written above.',
);
const intro = (name, v, c) => `This ${name} (the “Agreement”) is made on ${c.date(v.effectiveDate)}${v.city ? ` at ${v.city}` : ''} between the parties named above (each a “Party” and together the “Parties”).`;

// ── Common clauses ────────────────────────────────────────────────────────────
const confidentiality = (who = 'Each Party') => ['Confidentiality', `${who} shall keep confidential all business, technical, financial and customer information of the other Party received in connection with this Agreement, use it only for the purposes of this Agreement, and not disclose it to any third party except to its employees and advisers who need to know it and are bound by similar obligations. This obligation does not apply to information that is public, already lawfully known to the recipient, or required to be disclosed by law, and it survives termination of this Agreement.`];
const termination = (v, extra = '') => ['Termination', P(
  `Either Party may terminate this Agreement by giving ${n(v.noticeDays, 30)} days’ written notice to the other Party.`,
  'Either Party may terminate this Agreement immediately by written notice if the other Party commits a material breach and fails to remedy it within 15 days of being notified of it, or becomes insolvent or ceases to carry on business.',
  extra,
  'Termination does not affect rights and obligations that accrued before the date of termination, including payment of amounts already due.',
)];
const law = (v, c) => ['Governing Law', `This Agreement is governed by and shall be construed in accordance with the laws of ${c.country || 'the country in which the First Party is established'}.${v.city ? ` Subject to the clause on dispute resolution, the courts at ${v.city} shall have exclusive jurisdiction.` : ''}`];
const disputes = (v, c) => ['Dispute Resolution', `The Parties shall first try in good faith to settle any dispute arising out of or in connection with this Agreement through discussion between their senior representatives within 30 days. Any dispute not so settled shall be referred to arbitration by a sole arbitrator appointed by mutual agreement, in accordance with the arbitration law in force in ${c.country || 'the governing jurisdiction'}. The seat and venue of arbitration shall be ${v.city || 'the city of the First Party’s registered office'}, and the proceedings shall be conducted in English. The award shall be final and binding on the Parties.`];
const forceMajeure = () => ['Force Majeure', 'Neither Party shall be liable for any delay or failure to perform caused by events beyond its reasonable control, such as natural disasters, epidemics, war, riots, government action or failure of public utilities, provided it notifies the other Party promptly and takes reasonable steps to limit the effect. If such an event continues for more than 60 days, either Party may terminate this Agreement by written notice.'];
const general = () => ['Entire Agreement and General', list([
  'This Agreement (with its schedules, if any) is the entire agreement between the Parties on its subject matter and supersedes all earlier discussions, proposals and understandings.',
  'Any amendment must be in writing and signed by both Parties.',
  'Neither Party may assign or transfer this Agreement without the prior written consent of the other Party.',
  'If any provision is held invalid or unenforceable, the remaining provisions shall continue in full force.',
  'Notices shall be in writing and delivered by hand, registered post / courier or email to the addresses given above or as later notified.',
  'A failure or delay in exercising any right is not a waiver of it.',
  'This Agreement may be signed in counterparts, each of which is an original.',
])];
const independent = (who) => ['Relationship of the Parties', `${who} is an independent contractor. Nothing in this Agreement creates an employment, partnership, joint venture or agency relationship, and ${who.toLowerCase().startsWith('the ') ? who.toLowerCase() : who} has no authority to bind the other Party. ${who} is responsible for its own taxes, statutory contributions, insurance and personnel.`];

const partyFields = (role, placeholder) => [
  { key: 'party', label: `${role} name`, required: true, placeholder },
  { key: 'partyAddress', label: `${role} address`, type: 'textarea' },
  { key: 'effectiveDate', label: 'Agreement date', type: 'date', required: true, half: true, default: (c) => c.today },
];
const cityField = { key: 'city', label: 'City (place of signing / arbitration)', required: true, half: true, placeholder: 'e.g. Mumbai' };
const noticeField = { key: 'noticeDays', label: 'Termination notice (days)', type: 'number', half: true, default: '30' };
const termField = (d = '12') => ({ key: 'term', label: 'Term (months)', type: 'number', half: true, default: d });
const us = (c) => ({ name: c.company.name, details: [c.company.address, c.taxIdLabel && (c.company.gstin || c.company.tax_id) ? `${c.taxIdLabel}: ${c.company.gstin || c.company.tax_id}` : ''].filter(Boolean).join('\n') });
const plusTax = (c) => (c.taxLabel ? `, plus ${c.taxLabel} as applicable` : ', plus applicable taxes');

/** @type {import('./types').LetterTemplate[]} */
export default [
  {
    id: 'mutual-nda',
    category: 'agreements',
    title: 'Non-Disclosure Agreement (Mutual)',
    description: 'Two-way NDA protecting confidential information both parties share while evaluating or doing business together. Have a lawyer review before signing.',
    keywords: ['NDA', 'confidentiality agreement', 'mutual non-disclosure', 'secrecy agreement'],
    layout: 'agreement',
    fields: [
      ...partyFields('Other party', 'e.g. Green Leaf Foods Pvt Ltd'),
      cityField,
      { key: 'purpose', label: 'Purpose of sharing information', required: true, placeholder: 'e.g. evaluating a possible supply arrangement' },
      { key: 'term', label: 'Agreement term (years)', type: 'number', half: true, default: '2' },
      { key: 'survival', label: 'Confidentiality lasts (years after end)', type: 'number', half: true, default: '3' },
    ],
    parties: (v, c) => [
      { role: 'First Party', ...us(c) },
      { role: 'Second Party', name: v.party, details: v.partyAddress },
    ],
    witnesses: true,
    body: (v, c) => agreement(intro('Mutual Non-Disclosure Agreement', v, c), [
      ['Purpose', `The Parties wish to exchange certain confidential information for the purpose of ${stop(v.purpose)} (the “Purpose”). Each Party may act as a disclosing party (“Discloser”) and as a receiving party (“Recipient”).`],
      ['Confidential Information', '“Confidential Information” means all information disclosed by the Discloser to the Recipient, whether before or after the date of this Agreement, in writing, orally, electronically or by inspection, that is marked or identified as confidential or that a reasonable person would understand to be confidential, including business plans, prices, customer and supplier lists, financial information, designs, know-how, software, processes and trade secrets.'],
      ['Exclusions', `Confidential Information does not include information that the Recipient can show:\n${list([
        'is or becomes publicly available through no fault of the Recipient;',
        'was lawfully in the Recipient’s possession before disclosure without an obligation of confidence;',
        'is lawfully received from a third party without restriction on disclosure; or',
        'is independently developed by the Recipient without use of the Confidential Information.',
      ])}`],
      ['Obligations of the Recipient', `The Recipient shall:\n${list([
        'use the Confidential Information only for the Purpose;',
        'not disclose it to any third party, except to its directors, employees and professional advisers who need to know it for the Purpose and are bound by obligations of confidentiality no less strict than this Agreement;',
        'protect it with at least the same degree of care it uses for its own confidential information, and not less than reasonable care; and',
        'promptly notify the Discloser of any unauthorised use or disclosure.',
      ])}`],
      ['Disclosure Required by Law', 'If the Recipient is required by law, regulation or order of a court or authority to disclose any Confidential Information, it may do so to the extent required, provided that (where lawful) it gives the Discloser prompt prior notice and cooperates with any effort to obtain protective treatment.'],
      ['Return or Destruction', 'On written request of the Discloser, or on termination of this Agreement, the Recipient shall promptly return or destroy all Confidential Information and copies in its possession, except copies that must be retained by law or in routine electronic back-ups, which shall remain subject to this Agreement.'],
      ['No Licence or Obligation', 'All Confidential Information remains the property of the Discloser. Nothing in this Agreement grants any licence or right in any intellectual property, or obliges either Party to enter into any further transaction. Confidential Information is provided “as is”, without any warranty.'],
      ['Term', `This Agreement remains in force for ${n(v.term, 2)} years from the date above, unless terminated earlier by either Party on 30 days’ written notice. The obligations of confidentiality shall survive for ${n(v.survival, 3)} years after expiry or termination, and for trade secrets for as long as they remain trade secrets.`],
      ['Remedies', 'Each Party acknowledges that unauthorised disclosure may cause irreparable harm for which damages may not be an adequate remedy, and that the Discloser shall be entitled to seek injunctive or other equitable relief in addition to any other remedy available in law.'],
      law(v, c),
      disputes(v, c),
      general(),
    ]),
  },
  {
    id: 'memorandum-of-understanding',
    category: 'agreements',
    title: 'Memorandum of Understanding (MoU)',
    description: 'Records the shared intent, roles and next steps of two parties planning to work together; largely non-binding. Have a lawyer review before signing.',
    keywords: ['MoU', 'MOU', 'understanding', 'collaboration agreement', 'letter of understanding'],
    layout: 'agreement',
    fields: [
      ...partyFields('Other party', 'e.g. Sunrise Logistics LLP'),
      cityField,
      { key: 'objective', label: 'Objective of the collaboration', required: true, placeholder: 'e.g. jointly offering warehousing and distribution to FMCG clients in Gujarat' },
      { key: 'ourRole', label: 'Our responsibilities', type: 'textarea', placeholder: 'One per line' },
      { key: 'theirRole', label: 'Other party’s responsibilities', type: 'textarea', placeholder: 'One per line' },
      termField('12'),
      { key: 'costs', label: 'Sharing of costs / revenue', placeholder: 'e.g. each party bears its own costs; revenue shared 60:40' },
    ],
    parties: (v, c) => [
      { role: 'First Party', ...us(c) },
      { role: 'Second Party', name: v.party, details: v.partyAddress },
    ],
    witnesses: true,
    body: (v, c) => agreement(intro('Memorandum of Understanding', v, c).replace('(the “Agreement”)', '(the “MoU”)'), [
      ['Objective', `The Parties intend to work together for ${stop(v.objective)} (the “Project”). This MoU records their understanding of the main terms of the collaboration.`],
      ['Roles and Responsibilities', P(
        `**${c.company.name}** will:\n${v.ourRole ? list(lines(v.ourRole)) : '- carry out the activities agreed between the Parties from time to time.'}`,
        `**${v.party}** will:\n${v.theirRole ? list(lines(v.theirRole)) : '- carry out the activities agreed between the Parties from time to time.'}`,
      )],
      ['Costs and Revenue', v.costs ? `${stop(v.costs)}.` : 'Unless otherwise agreed in writing, each Party shall bear its own costs in connection with this MoU and the Project.'],
      ['Coordination', 'Each Party shall nominate a representative to coordinate the Project. The representatives shall meet periodically to review progress and agree on next steps.'],
      ['Term', `This MoU takes effect on the date above and remains in force for ${n(v.term, 12)} months, unless extended in writing or replaced by a definitive agreement, or terminated by either Party on 30 days’ written notice.`],
      ['Nature of this MoU', 'This MoU is a statement of intent and does not create legally binding obligations, except for the clauses on Costs and Revenue, Confidentiality, Governing Law, Dispute Resolution and this clause, which are binding. Binding commitments on the Project will arise only under a definitive agreement signed by both Parties.'],
      confidentiality(),
      ['Non-Exclusivity', 'Nothing in this MoU prevents either Party from entering into similar arrangements with others, unless the Parties agree otherwise in writing.'],
      law(v, c),
      disputes(v, c),
      general(),
    ]),
  },
  {
    id: 'service-agreement',
    category: 'agreements',
    title: 'Service Agreement',
    description: 'Agreement under which your business provides services to a client: scope, fees, payment, service standards and termination. Have a lawyer review before signing.',
    keywords: ['services contract', 'service level agreement', 'AMC', 'maintenance contract', 'client agreement'],
    layout: 'agreement',
    fields: [
      ...partyFields('Client', 'e.g. Green Leaf Foods Pvt Ltd'),
      cityField,
      { key: 'services', label: 'Services', type: 'textarea', required: true, placeholder: 'One per line, e.g. Monthly bookkeeping and payroll processing' },
      { key: 'fee', label: 'Fee', type: 'money', required: true, half: true },
      { key: 'feeBasis', label: 'Fee basis', type: 'select', options: ['per month', 'per quarter', 'one-time', 'per year'], default: 'per month', half: true },
      { key: 'paymentDays', label: 'Payment due (days from invoice)', type: 'number', half: true, default: '15' },
      termField('12'),
      noticeField,
    ],
    parties: (v, c) => [
      { role: 'Service Provider', ...us(c) },
      { role: 'Client', name: v.party, details: v.partyAddress },
    ],
    witnesses: true,
    body: (v, c) => agreement(intro('Service Agreement', v, c), [
      ['Definitions', `In this Agreement, “Services” means the services described in clause 2; “Fee” means the charges set out in clause 4; and “Deliverables” means any reports, documents or other output provided by the Service Provider as part of the Services.`],
      ['Scope of Services', `The Service Provider shall provide the following Services to the Client:\n${list(lines(v.services))}\n\nAny additional work outside this scope shall be agreed in writing and charged separately.`],
      ['Term', `This Agreement starts on the date above and continues for ${n(v.term, 12)} months, and may be renewed by mutual written agreement.`],
      ['Fees and Payment', P(
        `The Client shall pay the Service Provider a fee of ${amt(c, v.fee)} ${v.feeBasis || 'per month'}${plusTax(c)}.`,
        `The Service Provider shall raise invoices ${v.feeBasis === 'one-time' ? 'on completion of the Services or as agreed milestones are reached' : 'at the start of each billing period'}, and the Client shall pay each invoice within ${n(v.paymentDays, 15)} days of receipt. Any tax required to be withheld shall be deducted only as required by law, with the corresponding certificate provided promptly.`,
        'If payment is delayed, the Service Provider may, after giving 7 days’ written notice, suspend the Services until the overdue amount is paid.',
      )],
      ['Obligations of the Service Provider', list([
        'perform the Services with reasonable skill, care and diligence, in accordance with good industry practice and applicable law;',
        'use suitably qualified personnel and remain responsible for them;',
        'comply with the Client’s reasonable site, safety and security rules communicated in advance.',
      ])],
      ['Obligations of the Client', list([
        'provide timely information, access, approvals and cooperation reasonably required for the Services;',
        'pay the Fee in accordance with this Agreement;',
        'review Deliverables and raise any concerns within 7 days of receipt.',
      ])],
      ['Intellectual Property', 'On full payment, Deliverables prepared specifically for the Client shall belong to the Client. The Service Provider retains ownership of its pre-existing materials, tools and know-how, and grants the Client a non-exclusive licence to use them as part of the Deliverables.'],
      confidentiality(),
      ['Limitation of Liability', 'Neither Party shall be liable for indirect or consequential loss, or loss of profit. Except for liability arising from fraud, wilful misconduct or breach of confidentiality, the Service Provider’s total liability under this Agreement shall not exceed the Fees paid by the Client in the 12 months before the claim arose.'],
      termination(v, 'On termination, the Client shall pay for Services performed up to the date of termination.'),
      forceMajeure(),
      independent('The Service Provider'),
      law(v, c),
      disputes(v, c),
      general(),
    ]),
  },
  {
    id: 'supply-agreement',
    category: 'agreements',
    title: 'Supply Agreement',
    description: 'Framework agreement for your business to supply goods to a buyer against purchase orders: pricing, delivery, quality, warranty and payment. Have a lawyer review before signing.',
    keywords: ['supply contract', 'vendor agreement', 'rate contract', 'purchase agreement', 'distribution supply'],
    layout: 'agreement',
    fields: [
      ...partyFields('Buyer', 'e.g. Green Leaf Foods Pvt Ltd'),
      cityField,
      { key: 'products', label: 'Products', type: 'textarea', required: true, placeholder: 'One per line, e.g. Corrugated boxes 5-ply, as per approved drawings' },
      { key: 'pricing', label: 'Prices', placeholder: 'e.g. as per the price schedule annexed, fixed for 6 months' },
      { key: 'delivery', label: 'Delivery terms', placeholder: 'e.g. delivered to Buyer’s warehouse within 10 days of PO' },
      { key: 'paymentDays', label: 'Payment due (days from invoice)', type: 'number', half: true, default: '30' },
      { key: 'warranty', label: 'Warranty (months)', type: 'number', half: true, default: '6' },
      termField('12'),
    ],
    parties: (v, c) => [
      { role: 'Supplier', ...us(c) },
      { role: 'Buyer', name: v.party, details: v.partyAddress },
    ],
    witnesses: true,
    body: (v, c) => agreement(intro('Supply Agreement', v, c), [
      ['Definitions', '“Products” means the goods described in clause 2; “Purchase Order” or “PO” means a written order for Products issued by the Buyer under this Agreement; and “Specifications” means the description, drawings, samples or standards agreed in writing for the Products.'],
      ['Products and Orders', `The Supplier agrees to supply, and the Buyer may purchase, the following Products:\n${list(lines(v.products))}\n\nThe Buyer shall place Purchase Orders stating quantity, delivery date and delivery location. A PO is binding once accepted by the Supplier in writing or by dispatch. In case of conflict, this Agreement prevails over the terms of any PO.`],
      ['Term', `This Agreement starts on the date above and continues for ${n(v.term, 12)} months, and may be renewed by mutual written agreement. This Agreement does not oblige the Buyer to purchase any minimum quantity unless agreed in writing.`],
      ['Prices', `${v.pricing ? `Prices shall be ${stop(v.pricing)}` : 'Prices shall be as per the price schedule agreed in writing between the Parties'}${plusTax(c)}. Any revision of prices shall apply only to POs placed after the revision is agreed in writing.`],
      ['Delivery and Risk', `${v.delivery ? `${stop(v.delivery).replace(/^./, (m) => m.toUpperCase())}.` : 'Delivery shall be made to the location and on the date stated in the PO.'} The Supplier shall inform the Buyer promptly of any expected delay. Risk in the Products passes to the Buyer on delivery, and title passes on full payment.`],
      ['Quality, Inspection and Warranty', `The Products shall conform to the Specifications and be free from defects in material and workmanship. The Buyer may inspect the Products within 7 days of delivery and reject non-conforming Products by written notice with reasons. The Supplier warrants the Products for ${n(v.warranty, 6)} months from delivery, and shall at its option repair, replace or credit any Products that fail during this period due to a defect, except failures caused by misuse, improper storage or normal wear.`],
      ['Invoicing and Payment', `The Supplier shall issue a valid ${c.taxLabel ? `${c.taxLabel} ` : 'tax '}invoice for each delivery. The Buyer shall pay each undisputed invoice within ${n(v.paymentDays, 30)} days of receipt. Any disputed amount shall be notified in writing within 7 days of receipt of the invoice, and the undisputed part shall be paid on time.`],
      confidentiality(),
      ['Limitation of Liability', 'Neither Party shall be liable for indirect or consequential loss, or loss of profit. The Supplier’s total liability for any PO shall not exceed the price of the Products under that PO, except in cases of fraud or wilful misconduct.'],
      termination({ noticeDays: v.noticeDays || '60' }, 'POs accepted before termination shall be completed and paid for on the terms of this Agreement, unless the Parties agree otherwise.'),
      forceMajeure(),
      law(v, c),
      disputes(v, c),
      general(),
    ]),
  },
  {
    id: 'consultancy-agreement',
    category: 'agreements',
    title: 'Consultancy Agreement',
    description: 'Engages an outside consultant or consulting firm for your business: scope, fees, deliverables, IP, confidentiality and termination. Have a lawyer review before signing.',
    keywords: ['consultant agreement', 'advisory agreement', 'retainer agreement', 'professional services'],
    layout: 'agreement',
    fields: [
      ...partyFields('Consultant', 'e.g. Ananya Rao / Rao Advisory LLP'),
      cityField,
      { key: 'scope', label: 'Scope of consultancy', type: 'textarea', required: true, placeholder: 'One per line, e.g. Review of inventory processes and recommendations' },
      { key: 'fee', label: 'Fee', type: 'money', required: true, half: true },
      { key: 'feeBasis', label: 'Fee basis', type: 'select', options: ['per month', 'per day', 'per hour', 'for the whole assignment'], default: 'per month', half: true },
      termField('6'),
      noticeField,
    ],
    parties: (v, c) => [
      { role: 'Company', ...us(c) },
      { role: 'Consultant', name: v.party, details: v.partyAddress },
    ],
    witnesses: true,
    body: (v, c) => agreement(intro('Consultancy Agreement', v, c), [
      ['Definitions', '“Services” means the consultancy services described in clause 2; “Deliverables” means all reports, recommendations, documents and other work product created by the Consultant for the Company under this Agreement; and “Fee” means the consideration set out in clause 4.'],
      ['Scope of Services', `The Company engages the Consultant to provide the following Services:\n${list(lines(v.scope))}\n\nThe Consultant shall decide the manner and method of performing the Services, but shall coordinate with the Company’s nominated representative and meet agreed timelines.`],
      ['Term', `This Agreement starts on the date above and continues for ${n(v.term, 6)} months, unless extended in writing or terminated earlier under clause 9.`],
      ['Fees and Expenses', P(
        `The Company shall pay the Consultant ${amt(c, v.fee)} ${v.feeBasis || 'per month'}${plusTax(c)}, against the Consultant’s invoice. Invoices shall be paid within 15 days of receipt, after deduction of any tax required by law to be withheld.`,
        'Reasonable out-of-pocket expenses (such as travel outside the city) shall be reimbursed only if approved in writing in advance and supported by receipts.',
      )],
      ['Consultant’s Undertakings', list([
        'perform the Services diligently, professionally and in compliance with applicable law;',
        'disclose any conflict of interest promptly, and not act for a direct competitor of the Company on the same matter during the Term without the Company’s written consent;',
        'not make any commitment on behalf of the Company.',
      ])],
      ['Intellectual Property', 'All Deliverables shall, on payment of the relevant Fee, belong exclusively to the Company, and the Consultant hereby assigns to the Company all rights in them. The Consultant retains its pre-existing know-how and general skills, and grants the Company a perpetual, non-exclusive licence to use any of its pre-existing material included in the Deliverables.'],
      confidentiality('The Consultant'),
      independent('The Consultant'),
      termination(v, 'On termination, the Consultant shall hand over all Deliverables (complete or in progress) and Company material, and the Company shall pay for Services properly performed up to the date of termination.'),
      ['Limitation of Liability', 'Neither Party shall be liable for indirect or consequential loss, or loss of profit. Except for breach of confidentiality, fraud or wilful misconduct, each Party’s total liability shall not exceed the total Fees paid or payable under this Agreement.'],
      law(v, c),
      disputes(v, c),
      general(),
    ]),
  },
  {
    id: 'freelancer-agreement',
    category: 'agreements',
    title: 'Freelancer / Independent Contractor Agreement',
    description: 'Engages a freelancer for a defined project with deliverables, deadline, fee, IP assignment and confidentiality — not employment. Have a lawyer review before signing.',
    keywords: ['freelance contract', 'independent contractor', 'contract worker', 'gig agreement', 'work for hire'],
    layout: 'agreement',
    fields: [
      ...partyFields('Freelancer', 'e.g. Karan Malhotra'),
      cityField,
      { key: 'deliverables', label: 'Project & deliverables', type: 'textarea', required: true, placeholder: 'One per line, e.g. Design of company website (5 pages)' },
      { key: 'deadline', label: 'Deadline', type: 'date', half: true },
      { key: 'fee', label: 'Total fee', type: 'money', required: true, half: true },
      { key: 'schedule', label: 'Payment schedule', placeholder: 'e.g. 30% on signing, 70% on final delivery' },
      noticeField,
    ],
    parties: (v, c) => [
      { role: 'Client', ...us(c) },
      { role: 'Freelancer', name: v.party, details: v.partyAddress },
    ],
    witnesses: true,
    body: (v, c) => agreement(intro('Independent Contractor Agreement', v, c), [
      ['Definitions', '“Project” means the work described in clause 2; “Deliverables” means all work product created by the Freelancer for the Client under this Agreement, including drafts, source files and designs; and “Fee” means the amount set out in clause 4.'],
      ['Project and Deliverables', `The Client engages the Freelancer to deliver the following:\n${list(lines(v.deliverables))}\n\nChanges to the scope shall be agreed in writing, together with any change in Fee or timeline.`],
      ['Timeline and Acceptance', `${v.deadline ? `The Freelancer shall complete and deliver the Deliverables on or before ${c.date(v.deadline)}.` : 'The Freelancer shall deliver the Deliverables within the timeline agreed in writing.'} The Client shall review each Deliverable within 7 days and either accept it or give reasonable written comments; the Freelancer shall make reasonable corrections without extra charge. A Deliverable not commented on within this period is deemed accepted.`],
      ['Fee and Payment', `The Client shall pay the Freelancer a total fee of ${amt(c, v.fee)}${v.schedule ? `, payable as follows: ${stop(v.schedule)}` : ', payable on acceptance of the Deliverables'}. The Freelancer shall raise invoices${c.taxLabel ? ` (including ${c.taxLabel} where the Freelancer is registered)` : ''}, which the Client shall pay within 15 days of receipt, after deduction of any tax required by law to be withheld.`],
      ['Independent Contractor', 'The Freelancer is an independent contractor and not an employee of the Client. The Freelancer controls the manner, place and hours of work, uses their own equipment, and is solely responsible for their own taxes, insurance and statutory contributions. The Freelancer is not entitled to any employee benefits and has no authority to bind the Client.'],
      ['Intellectual Property', 'On payment of the Fee for a Deliverable, all rights, title and interest in that Deliverable, including copyright, shall vest in and are hereby assigned to the Client, and the Freelancer waives any moral rights to the extent permitted by law. The Freelancer confirms that the Deliverables are original and do not infringe any third-party rights, and shall disclose any third-party or open-source material used. The Freelancer may show the work in a portfolio only with the Client’s written consent.'],
      confidentiality('The Freelancer'),
      termination(v, 'On termination, the Freelancer shall deliver all work in progress, and the Client shall pay for work properly completed up to the date of termination on a pro-rata basis.'),
      law(v, c),
      disputes(v, c),
      general(),
    ]),
  },
  {
    id: 'commercial-lease-agreement',
    category: 'agreements',
    title: 'Commercial Lease / Rent Agreement',
    description: 'Simple agreement for renting a shop, office or warehouse to your business: rent, deposit, lock-in, maintenance and handover. Local stamp duty and registration rules apply. Have a lawyer review before signing.',
    keywords: ['rent agreement', 'lease deed', 'leave and licence', 'office rent', 'shop rent', 'tenancy agreement'],
    layout: 'agreement',
    fields: [
      { key: 'party', label: 'Landlord name', required: true, placeholder: 'e.g. Suresh Patil' },
      { key: 'partyAddress', label: 'Landlord address', type: 'textarea' },
      { key: 'premises', label: 'Premises (address & area)', type: 'textarea', required: true, placeholder: 'e.g. Shop No. 4, ground floor, 450 sq. ft., Shivaji Nagar, Pune' },
      { key: 'effectiveDate', label: 'Lease start date', type: 'date', required: true, half: true, default: (c) => c.today },
      { key: 'term', label: 'Term (months)', type: 'number', required: true, half: true, default: '11' },
      { key: 'rent', label: 'Monthly rent', type: 'money', required: true, half: true },
      { key: 'deposit', label: 'Security deposit', type: 'money', half: true },
      { key: 'lockIn', label: 'Lock-in (months)', type: 'number', half: true },
      { key: 'escalation', label: 'Rent increase on renewal (%)', type: 'number', half: true },
      cityField,
    ],
    parties: (v, c) => [
      { role: 'Landlord', name: v.party, details: v.partyAddress },
      { role: 'Tenant', ...us(c) },
    ],
    witnesses: true,
    body: (v, c) => agreement(intro('Lease Agreement', v, c), [
      ['Premises', `The Landlord is the lawful owner of, and has the right to let, the premises at ${stop(v.premises)}, together with its fittings and fixtures (the “Premises”). The Landlord lets and the Tenant takes the Premises on the terms below.`],
      ['Term', `The lease is for ${n(v.term, 11)} months starting from ${c.date(v.effectiveDate)}. It may be renewed by mutual written agreement${v.escalation ? `, with the rent increased by ${v.escalation}% on each renewal` : ' on terms then agreed'}.${v.lockIn ? ` Neither Party may terminate the lease during the first ${v.lockIn} months (the lock-in period), except for material breach.` : ''}`],
      ['Rent and Payment', `The Tenant shall pay a monthly rent of ${amt(c, v.rent)} in advance on or before the 5th day of each month by bank transfer to the Landlord’s account. ${c.taxLabel ? `${c.taxLabel}, if applicable on the rent, shall be payable in addition against a valid invoice. ` : ''}Any tax required by law to be withheld from the rent shall be deducted and the certificate provided to the Landlord.`],
      ['Security Deposit', v.deposit
        ? `The Tenant has paid / shall pay an interest-free refundable security deposit of ${amt(c, v.deposit)}. The Landlord shall refund it on the Tenant vacating and handing over the Premises, after deducting only unpaid rent, unpaid charges and the cost of repairing damage beyond normal wear and tear, with details of any deduction.`
        : 'No security deposit is payable under this Agreement.'],
      ['Use of Premises', `The Tenant shall use the Premises only for its lawful business purposes. The Landlord consents to the Tenant using the address of the Premises for its business registrations${c.taxLabel ? `, including ${c.taxLabel},` : ''} and shall provide any no-objection letter or document reasonably required for this. The Tenant shall not sub-let, assign or part with possession of the Premises without the Landlord’s written consent.`],
      ['Charges and Maintenance', 'The Tenant shall pay electricity, water and other utility charges as per actual consumption, and the routine maintenance or society charges relating to its use. The Landlord shall pay property tax and bear structural and major repairs. The Tenant shall keep the Premises in good condition and carry out minor day-to-day repairs.'],
      ['Alterations and Access', 'The Tenant may make non-structural interior alterations and install signboards with the Landlord’s prior written consent, and shall remove them on vacating if asked to do so. The Landlord may inspect the Premises at a reasonable time with prior notice.'],
      termination({ noticeDays: v.noticeDays || '60' }, v.lockIn ? 'A notice of termination may not take effect before the end of the lock-in period, except in case of material breach.' : ''),
      ['Handover', 'On expiry or termination, the Tenant shall hand over vacant and peaceful possession of the Premises in the condition in which it was received, subject to normal wear and tear.'],
      ['Stamp Duty and Registration', 'Stamp duty and registration charges on this Agreement, where applicable, shall be borne as agreed between the Parties and, failing agreement, equally. The Parties shall cooperate to register this Agreement where registration is required by local law.'],
      law(v, c),
      disputes(v, c),
      general(),
    ]),
  },
  {
    id: 'commission-agent-agreement',
    category: 'agreements',
    title: 'Sales / Commission Agent Agreement',
    description: 'Appoints a sales agent to find customers for your products in a territory in return for commission on paid sales. Have a lawyer review before signing.',
    keywords: ['commission agreement', 'sales agent', 'sales representative agreement', 'brokerage agreement', 'referral agreement'],
    layout: 'agreement',
    fields: [
      ...partyFields('Agent', 'e.g. Prakash Enterprises'),
      cityField,
      { key: 'products', label: 'Products / services', required: true, placeholder: 'e.g. our range of industrial adhesives' },
      { key: 'territory', label: 'Territory', required: true, placeholder: 'e.g. Tamil Nadu and Kerala' },
      { key: 'commission', label: 'Commission (% of net invoice value)', type: 'number', required: true, half: true, placeholder: 'e.g. 5' },
      { key: 'exclusive', label: 'Exclusivity', type: 'select', options: ['Non-exclusive', 'Exclusive'], default: 'Non-exclusive', half: true },
      termField('12'),
      noticeField,
    ],
    parties: (v, c) => [
      { role: 'Principal', ...us(c) },
      { role: 'Agent', name: v.party, details: v.partyAddress },
    ],
    witnesses: true,
    body: (v, c) => agreement(intro('Commission Agent Agreement', v, c), [
      ['Definitions', `“Products” means ${stop(v.products)}; “Territory” means ${stop(v.territory)}; “Net Invoice Value” means the amount invoiced by the Principal to a customer, excluding ${c.taxLabel ? `${c.taxLabel}, other ` : ''}taxes, freight, insurance and any discounts, returns or credit notes; and “Accepted Order” means an order from a customer introduced by the Agent and accepted in writing by the Principal.`],
      ['Appointment', `The Principal appoints the Agent, on a ${(v.exclusive || 'Non-exclusive').toLowerCase()} basis, to promote and solicit orders for the Products from customers in the Territory, and the Agent accepts the appointment.${v.exclusive === 'Exclusive' ? ' During the Term, the Principal shall not appoint another agent for the Products in the Territory, but may sell directly to customers.' : ' The Principal may appoint other agents or sell directly in the Territory.'}`],
      ['Term', `This Agreement starts on the date above and continues for ${n(v.term, 12)} months, and may be renewed by mutual written agreement.`],
      ['Duties of the Agent', list([
        'actively promote the Products in the Territory and pass all enquiries and orders to the Principal promptly;',
        'quote only the prices, terms and specifications authorised in writing by the Principal;',
        'not make any representation, warranty or commitment on behalf of the Principal, and not collect payment unless specifically authorised in writing;',
        'comply with applicable law, including anti-bribery law, and not act for competing products in the Territory without the Principal’s written consent;',
        'provide market information and monthly reports on activities as reasonably requested.',
      ])],
      ['Rights of the Principal', 'The Principal may accept or reject any order at its discretion, and shall fix prices and terms of sale. The Principal shall provide the Agent with price lists, product literature and samples reasonably required.'],
      ['Commission', P(
        `The Principal shall pay the Agent a commission of ${n(v.commission, '__')}% of the Net Invoice Value of each Accepted Order from customers in the Territory introduced by the Agent.`,
        'Commission is earned only when the Principal has received full payment from the customer, and shall be paid within 15 days after the end of the month in which payment is received, against the Agent’s invoice. No commission is payable on amounts not collected, and commission already paid on sums later refunded or credited shall be adjusted.',
        `The commission covers all of the Agent’s costs and expenses. ${c.taxLabel ? `${c.taxLabel}, if applicable on the commission, shall be paid in addition against a valid invoice. ` : ''}Any tax required by law to be withheld shall be deducted and the certificate provided.`,
      )],
      independent('The Agent'),
      confidentiality(),
      termination(v, 'Commission on Accepted Orders received before termination shall be paid when the customer’s payment is received, even if received after termination. No other compensation shall be payable on termination, except as required by law.'),
      law(v, c),
      disputes(v, c),
      general(),
    ]),
  },
];
