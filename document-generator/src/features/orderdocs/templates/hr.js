/**
 * Employment & HR letters and certificates. Format: SCHEMA.md in this folder.
 */

// ---------- helpers ----------

/** Join non-empty paragraphs with a blank line. */
const P = (...parts) => parts.filter((p) => p && String(p).trim()).join('\n\n');
/** "Ms. Priya Nair" (title optional). */
const who = (v) => [v.gender, v.name].filter(Boolean).join(' ');
/** Gender helpers that fall back to neutral wording when no title is chosen. */
const pron = (v, c) => (v.gender ? c.pronoun(v.gender) : 'them');
const poss = (v, c) => (v.gender ? c.possessive(v.gender) : 'their');
const subj = (v, c) => (v.gender ? c.subject(v.gender) : 'they');
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** Parse a money string ("45,000.00") to a number, or NaN. */
const num = (x) => {
  if (x === undefined || x === null || String(x).trim() === '') return NaN;
  const n = Number(String(x).replace(/[^0-9.-]/g, ''));
  return String(x).replace(/[^0-9.-]/g, '') === '' ? NaN : n;
};
/** Money value safe for c.money: a number when parseable, else the original text. */
const amt = (x) => (Number.isNaN(num(x)) ? x : num(x));
const lines = (text) => String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);

/**
 * Salary table. rows: [label, monthlyValue]. Only filled rows are shown; a total row is added when all are numeric.
 * annual: also show an annual column.
 */
const salaryTable = (c, rows, { annual = false, totalLabel = 'Gross salary' } = {}) => {
  const filled = rows.filter(([, val]) => val && String(val).trim());
  if (!filled.length) return '';
  const allNum = filled.every(([, val]) => !Number.isNaN(num(val)));
  const head = annual ? '| Component | Monthly | Annual |' : '| Component | Monthly amount |';
  const row = (label, val) => {
    const n = num(val);
    if (!annual) return `| ${label} | ${c.money(val)} |`;
    return `| ${label} | ${c.money(val)} | ${Number.isNaN(n) ? '' : c.money(n * 12)} |`;
  };
  const out = [head, ...filled.map(([l, val]) => row(l, val))];
  if (allNum && filled.length > 1) {
    const total = filled.reduce((s, [, val]) => s + num(val), 0);
    out.push(annual ? `| ${totalLabel} | ${c.money(total)} | ${c.money(total * 12)} |` : `| ${totalLabel} | ${c.money(total)} |`);
  }
  return out.join('\n');
};

/** Wording for statutory end-of-service dues by country. */
const statutoryDues = (c) => {
  if (c.country === 'India') return 'provident fund and gratuity (where applicable)';
  if (c.country === 'United Arab Emirates' || c.country === 'Saudi Arabia' || c.country === 'Oman' || c.country === 'Qatar' || c.country === 'Kuwait' || c.country === 'Bahrain') return 'end-of-service gratuity (where applicable)';
  return 'any statutory dues (where applicable)';
};

// ---------- field factories ----------

const F = {
  name: (label = 'Employee name', placeholder = 'e.g. Priya Nair') => ({ key: 'name', label, required: true, placeholder }),
  gender: () => ({ key: 'gender', label: 'Refer to as', type: 'select', options: ['Ms.', 'Mr.', 'Mx.'], default: 'Ms.', half: true }),
  empId: () => ({ key: 'empId', label: 'Employee ID', placeholder: 'e.g. EMP-0142', half: true }),
  designation: (label = 'Designation', required = true) => ({ key: 'designation', label, required, placeholder: 'e.g. Senior Accountant' }),
  department: () => ({ key: 'department', label: 'Department', placeholder: 'e.g. Finance', half: true }),
  address: (label = 'Address') => ({ key: 'address', label, type: 'textarea', placeholder: 'Street, city, PIN' }),
  date: (key, label, required = false, def) => ({ key, label, type: 'date', required, ...(def ? { default: def } : {}) }),
  money: (key, label, required = false) => ({ key, label, type: 'money', required }),
  text: (key, label, extra = {}) => ({ key, label, ...extra }),
  area: (key, label, extra = {}) => ({ key, label, type: 'textarea', ...extra }),
};

const today = (c) => c.today;

/** @type {import('./types').LetterTemplate[]} */
export default [
  // ------------------------------------------------------------------ Offer letter
  {
    id: 'offer-letter',
    category: 'hr',
    title: 'Offer Letter',
    description: 'Offers a position to a selected candidate with designation, joining date, CTC and the date by which to accept.',
    keywords: ['job offer', 'employment offer', 'selection letter', 'ctc'],
    layout: 'letter',
    fields: [
      F.name('Candidate name'),
      F.address('Candidate address'),
      F.designation(),
      F.department(),
      F.date('joinDate', 'Expected date of joining', true),
      F.money('ctc', 'Annual CTC / gross salary', true),
      F.text('location', 'Work location', { placeholder: 'e.g. Pune office', half: true }),
      F.text('probation', 'Probation period', { default: '6 months', half: true }),
      F.date('acceptBy', 'Accept offer by'),
    ],
    to: (v) => [v.name, v.address],
    subject: (v) => `Offer of employment — ${v.designation}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `With reference to your application and the subsequent interviews, we are pleased to offer you the position of **${v.designation}**${v.department ? ` in our ${v.department} department` : ''} at ${c.company.name}${v.location ? `, based at ${v.location}` : ''}.`,
      `Your annual cost to company (CTC) will be **${c.money(v.ctc)}** (${c.words(v.ctc)}). A detailed salary breakup will be shared with your appointment letter.`,
      `We would like you to join us on **${c.date(v.joinDate)}**.${v.probation ? ` You will be on probation for ${v.probation} from your date of joining.` : ''}`,
      'This offer is subject to the following:',
      [
        '1. Satisfactory verification of your educational certificates, previous employment and references.',
        '2. Submission of relieving letter from your previous employer (if applicable), identity and address proof, and recent photographs on the day of joining.',
        '3. Your being found medically fit for the role, where required.',
      ].join('\n'),
      'Your detailed terms of employment will be set out in the appointment letter issued on joining.',
      `Please sign and return a copy of this letter as a token of your acceptance${v.acceptBy ? ` on or before **${c.date(v.acceptBy)}**, failing which this offer will stand withdrawn` : ''}.`,
      `We look forward to welcoming you to ${c.company.name}.`,
    ),
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, have read and understood the terms of this offer and accept the position of ${v.designation}. I will report for duty on the date mentioned above.`,
  },

  // ------------------------------------------------------------------ Appointment letter
  {
    id: 'appointment-letter',
    category: 'hr',
    title: 'Appointment Letter',
    description: 'Formal letter of appointment with salary breakup, probation, notice period, working hours, confidentiality and an acceptance block.',
    keywords: ['employment letter', 'appointment order', 'salary breakup', 'ctc', 'terms of employment'],
    layout: 'letter',
    fields: [
      F.name(),
      F.address(),
      F.designation(),
      F.date('joinDate', 'Date of joining', true),
      F.money('basic', 'Basic salary (monthly)', true),
      F.money('hra', 'House rent allowance (monthly)'),
      F.money('other', 'Other allowances (monthly)'),
      F.text('probation', 'Probation period', { default: '6 months', half: true }),
      F.text('notice', 'Notice period', { default: '30 days', half: true }),
      F.text('hours', 'Working hours', { default: '9:30 am to 6:00 pm, Monday to Saturday' }),
    ],
    to: (v) => [v.name, v.address],
    subject: (v) => `Letter of appointment — ${v.designation}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => {
      const table = salaryTable(c, [['Basic salary', v.basic], ['House rent allowance', v.hra], ['Other allowances', v.other]], { annual: true, totalLabel: 'Gross salary' });
      const probation = v.probation || '6 months';
      const notice = v.notice || '30 days';
      return P(
        `We are pleased to appoint you as **${v.designation}** at ${c.company.name} with effect from **${c.date(v.joinDate)}**, on the following terms and conditions.`,
        '## 1. Remuneration',
        `Your monthly salary will be as follows. Salary is paid monthly, subject to deduction of applicable taxes and statutory contributions.`,
        table,
        'Salary details are confidential and must not be discussed with other employees.',
        '## 2. Probation and confirmation',
        `You will be on probation for ${probation} from your date of joining. Your performance will be reviewed during this period, and on satisfactory completion you will be confirmed in writing. The company may extend the probation period if required. During probation, either party may end the employment by giving 15 days’ written notice or salary in lieu thereof.`,
        '## 3. Notice period',
        `After confirmation, either party may terminate this employment by giving written notice of ${notice} or salary in lieu of notice. The company may terminate your employment without notice in case of misconduct, breach of trust or breach of these terms.`,
        '## 4. Working hours and leave',
        `Your normal working hours are ${v.hours || 'as per company policy'}. You may be required to work additional hours when the business needs it. You will be entitled to leave and holidays as per company policy${c.country === 'India' ? ' and applicable labour laws' : ' and applicable law'}.`,
        '## 5. Duties and transfer',
        'You will perform the duties assigned to you from time to time and follow all company policies, rules and instructions. You may be transferred to any department, office or associated business of the company as required.',
        '## 6. Confidentiality',
        'You shall not, during or after your employment, disclose any confidential information about the company, its customers, suppliers, prices, processes or business to any person, except as required for your work. All documents, data and property of the company must be returned on leaving.',
        '## 7. Other employment',
        'You will devote your full working time to the company and shall not take up any other employment or business, paid or unpaid, without prior written permission.',
        '## 8. Documents',
        'This appointment is based on the information and documents you have provided. If any of it is found to be false, the company may terminate your employment without notice.',
        'Please sign the duplicate copy of this letter in acceptance of these terms and return it to the HR department.',
        `We welcome you to ${c.company.name} and wish you a long and rewarding career with us.`,
      );
    },
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, have read and understood the terms and conditions of this appointment and accept them. I will join on the date mentioned above.`,
  },

  // ------------------------------------------------------------------ Joining letter
  {
    id: 'joining-acknowledgement',
    category: 'hr',
    title: 'Joining Letter (Joining Report Acknowledgement)',
    description: 'Acknowledges that a new employee has reported for duty and records the joining date, designation and reporting manager.',
    keywords: ['joining report', 'joining letter', 'report for duty', 'onboarding'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.department(),
      F.date('joinDate', 'Date of joining', true, today),
      F.text('manager', 'Reporting to', { placeholder: 'e.g. Rahul Mehta, Finance Manager' }),
      F.text('location', 'Work location', { placeholder: 'e.g. Head office' }),
    ],
    to: (v) => [v.name, v.empId ? `Employee ID: ${v.empId}` : ''],
    subject: () => 'Acknowledgement of joining',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `We acknowledge receipt of your joining report and confirm that you have joined ${c.company.name} as **${v.designation}**${v.department ? ` in the ${v.department} department` : ''} on **${c.date(v.joinDate)}**.`,
      [
        v.empId ? `- Employee ID: ${v.empId}` : '',
        v.manager ? `- Reporting to: ${v.manager}` : '',
        v.location ? `- Work location: ${v.location}` : '',
      ].filter(Boolean).join('\n'),
      'Please complete your joining formalities with the HR department, including submission of copies of your educational certificates, identity and address proof, bank account details and photographs, if not already done.',
      'Your service will be governed by the terms of your appointment letter and the policies of the company in force from time to time.',
      'We welcome you to the team and wish you every success.',
    ),
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ Experience certificate
  {
    id: 'experience-certificate',
    category: 'hr',
    title: 'Experience Certificate',
    description: 'Confirms the period of employment, designation and conduct of a former employee.',
    keywords: ['service certificate', 'work experience', 'employment certificate'],
    layout: 'certificate',
    fields: [
      F.name(),
      F.gender(),
      F.empId(),
      F.designation('Last designation'),
      F.department(),
      F.date('from', 'Joined on', true),
      F.date('to', 'Last working day', true),
      F.area('duties', 'Main duties (optional)', { placeholder: 'One per line' }),
    ],
    subject: (v) => `Experience certificate — ${v.name}`,
    salutation: () => 'To whom it may concern',
    body: (v, c) => P(
      `This is to certify that **${who(v)}**${v.empId ? ` (Employee ID ${v.empId})` : ''} was employed with ${c.company.name} from **${c.date(v.from)}** to **${c.date(v.to)}**. At the time of leaving, ${subj(v, c)} held the position of **${v.designation}**${v.department ? ` in the ${v.department} department` : ''}.`,
      v.duties ? `During ${poss(v, c)} tenure, ${poss(v, c)} responsibilities included:` : '',
      v.duties ? c.bullets(v.duties) : '',
      `During ${poss(v, c)} employment with us, we found ${pron(v, c)} sincere, hardworking and dependable. ${cap(poss(v, c))} conduct was good.`,
      `We wish ${pron(v, c)} every success in ${poss(v, c)} future endeavours.`,
    ),
    closing: 'For and on behalf of',
  },

  // ------------------------------------------------------------------ Relieving letter
  {
    id: 'relieving-letter',
    category: 'hr',
    title: 'Relieving Letter',
    description: 'Confirms that an employee who resigned has been relieved of duties after completing exit formalities.',
    keywords: ['release letter', 'exit letter', 'resignation', 'relieved'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.address(),
      F.designation(),
      F.date('resignDate', 'Resignation dated'),
      F.date('lastDay', 'Relieved on (last working day)', true),
    ],
    to: (v) => [v.name, v.empId ? `Employee ID: ${v.empId}` : '', v.address],
    subject: () => 'Relieving letter',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `This is with reference to your resignation${v.resignDate ? ` dated ${c.date(v.resignDate)}` : ''} from the position of **${v.designation}**. Your resignation has been accepted, and you are relieved from your duties with ${c.company.name} with effect from the close of business on **${c.date(v.lastDay)}**.`,
      'We confirm that you have handed over your responsibilities and company property, and your full and final settlement will be processed as per company policy.',
      'Please note that you continue to be bound by the confidentiality obligations in your terms of employment even after leaving the company.',
      'We thank you for your contribution and wish you success in your future career.',
    ),
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ Relieving cum experience
  {
    id: 'relieving-experience-letter',
    category: 'hr',
    title: 'Relieving cum Experience Letter',
    description: 'A single letter that relieves an employee and certifies the period of service, designation and conduct.',
    keywords: ['relieving and experience', 'service letter', 'exit letter'],
    layout: 'letter',
    fields: [
      F.name(),
      F.gender(),
      F.empId(),
      F.designation('Last designation'),
      F.date('from', 'Joined on', true),
      F.date('to', 'Last working day', true),
      F.date('resignDate', 'Resignation dated'),
      F.area('duties', 'Main duties (optional)', { placeholder: 'One per line' }),
    ],
    to: (v) => [who(v), v.empId ? `Employee ID: ${v.empId}` : ''],
    subject: () => 'Relieving and experience letter',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `This is with reference to your resignation${v.resignDate ? ` dated ${c.date(v.resignDate)}` : ''}. We confirm that your resignation has been accepted and you are relieved from the services of ${c.company.name} with effect from the close of business on **${c.date(v.to)}**.`,
      `We further certify that you worked with us from **${c.date(v.from)}** to **${c.date(v.to)}**, and your designation at the time of leaving was **${v.designation}**.`,
      v.duties ? 'Your responsibilities included:' : '',
      v.duties ? c.bullets(v.duties) : '',
      'During your tenure, your conduct and performance were found to be good. You have handed over all charge and company property, and your full and final settlement will be processed as per company policy.',
      'We thank you for your services and wish you success in all your future endeavours.',
    ),
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ Salary certificate
  {
    id: 'salary-certificate',
    category: 'hr',
    title: 'Salary Certificate',
    description: 'Certifies an employee’s current monthly salary with a breakup, for bank loans, visas or rental agreements.',
    keywords: ['salary slip certificate', 'income certificate', 'pay certificate', 'loan', 'visa'],
    layout: 'certificate',
    fields: [
      F.name(),
      F.gender(),
      F.empId(),
      F.designation(),
      F.date('joinDate', 'Date of joining', true),
      F.money('basic', 'Basic salary (monthly)', true),
      F.money('hra', 'House rent allowance (monthly)'),
      F.money('other', 'Other allowances (monthly)'),
      F.money('deductions', 'Total deductions (monthly)'),
      F.text('purpose', 'Purpose', { placeholder: 'e.g. home loan application with ABC Bank' }),
    ],
    subject: (v) => `Salary certificate — ${v.name}`,
    salutation: () => 'To whom it may concern',
    body: (v, c) => {
      const comps = [['Basic salary', v.basic], ['House rent allowance', v.hra], ['Other allowances', v.other]].filter(([, x]) => x);
      const allNum = comps.every(([, x]) => !Number.isNaN(num(x)));
      const gross = allNum ? comps.reduce((s, [, x]) => s + num(x), 0) : NaN;
      const rows = ['| Component | Monthly amount |', ...comps.map(([l, x]) => `| ${l} | ${c.money(x)} |`)];
      if (!Number.isNaN(gross) && comps.length > 1) rows.push(`| Gross salary | ${c.money(gross)} |`);
      if (v.deductions) {
        rows.push(`| Less: deductions | ${c.money(v.deductions)} |`);
        if (!Number.isNaN(gross) && !Number.isNaN(num(v.deductions))) rows.push(`| Net salary | ${c.money(gross - num(v.deductions))} |`);
      }
      return P(
        `This is to certify that **${who(v)}**${v.empId ? ` (Employee ID ${v.empId})` : ''} has been working with ${c.company.name} since **${c.date(v.joinDate)}** and currently holds the position of **${v.designation}**.`,
        `${cap(poss(v, c))} current monthly salary is as follows:`,
        rows.join('\n'),
        v.purpose ? `This certificate is issued at ${poss(v, c)} request for the purpose of ${v.purpose}.` : `This certificate is issued at ${poss(v, c)} request.`,
        'This certificate does not create any financial obligation or guarantee on the part of the company.',
      );
    },
    closing: 'For and on behalf of',
  },

  // ------------------------------------------------------------------ Employment verification
  {
    id: 'employment-verification-letter',
    category: 'hr',
    title: 'Employment Verification Letter',
    description: 'Confirms current or past employment, designation and dates in reply to a verification request from a bank, landlord or employer.',
    keywords: ['background verification', 'employment confirmation', 'bgv', 'reference check'],
    layout: 'letter',
    fields: [
      F.text('recipient', 'Addressed to', { placeholder: 'e.g. The Manager, XYZ Bank (or leave blank)' }),
      F.address('Recipient address'),
      F.name(),
      F.gender(),
      F.designation(),
      F.date('joinDate', 'Date of joining', true),
      F.text('status', 'Employment status', { type: 'select', options: ['Currently employed', 'Former employee'], default: 'Currently employed', half: true }),
      F.date('lastDay', 'Last working day (if former employee)'),
      F.money('salary', 'Annual salary (only if requested)'),
    ],
    to: (v) => (v.recipient ? [v.recipient, v.address] : []),
    subject: (v) => `Employment verification — ${v.name}`,
    salutation: (v) => (v.recipient ? 'Dear Sir/Madam,' : 'To whom it may concern'),
    body: (v, c) => {
      const former = v.status === 'Former employee';
      return P(
        'This letter is issued in response to your request for verification of employment.',
        former
          ? `We confirm that **${who(v)}** was employed with ${c.company.name} as **${v.designation}** from **${c.date(v.joinDate)}**${v.lastDay ? ` to **${c.date(v.lastDay)}**` : ''}.`
          : `We confirm that **${who(v)}** is employed with ${c.company.name} as **${v.designation}** and has been with us since **${c.date(v.joinDate)}**. ${cap(subj(v, c))} ${v.gender === 'Mx.' || !v.gender ? 'are' : 'is'} a full-time employee.`,
        v.salary ? `${cap(poss(v, c))} ${former ? 'last drawn' : 'current'} annual salary is ${c.money(v.salary)}.` : '',
        'This information is provided in confidence for verification purposes only and without any liability on the part of the company. Please contact us if you need any further information.',
      );
    },
    closing: 'Yours faithfully,',
  },

  // ------------------------------------------------------------------ Increment
  {
    id: 'salary-increment-letter',
    category: 'hr',
    title: 'Salary Increment Letter',
    description: 'Informs an employee of a salary revision after the annual review, with the revised amount and effective date.',
    keywords: ['salary hike', 'pay revision', 'appraisal letter', 'raise'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.money('oldSalary', 'Current salary (monthly)'),
      F.money('newSalary', 'Revised salary (monthly)', true),
      F.date('effective', 'Effective from', true),
      F.text('reason', 'Basis of revision', { default: 'annual performance review' }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: () => 'Revision of salary',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => {
      const o = num(v.oldSalary);
      const n = num(v.newSalary);
      const pct = !Number.isNaN(o) && !Number.isNaN(n) && o > 0 ? ` — an increase of ${(((n - o) / o) * 100).toFixed(1)}%` : '';
      return P(
        `We are pleased to inform you that, based on the ${v.reason || 'annual performance review'}, the management has revised your salary with effect from **${c.date(v.effective)}**.`,
        v.oldSalary
          ? `Your monthly salary has been revised from ${c.money(v.oldSalary)} to **${c.money(v.newSalary)}**${pct}.`
          : `Your revised monthly salary will be **${c.money(v.newSalary)}**.`,
        'All other terms and conditions of your employment remain unchanged. Your revised salary details are confidential.',
        'We appreciate your contribution and look forward to your continued commitment to the company.',
      );
    },
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ Promotion
  {
    id: 'promotion-letter',
    category: 'hr',
    title: 'Promotion Letter',
    description: 'Announces an employee’s promotion to a new designation, with the effective date and revised salary.',
    keywords: ['promotion', 'elevation', 'new designation'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation('Current designation'),
      F.text('newDesignation', 'New designation', { required: true, placeholder: 'e.g. Accounts Manager' }),
      F.date('effective', 'Effective from', true),
      F.money('newSalary', 'Revised salary (monthly)'),
      F.text('manager', 'Will report to', { placeholder: 'e.g. Finance Head' }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: (v) => `Promotion to ${v.newDesignation}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `We are pleased to inform you that, in recognition of your performance and contribution, you have been promoted from ${v.designation} to **${v.newDesignation}** with effect from **${c.date(v.effective)}**.`,
      v.newSalary ? `Consequent to this promotion, your monthly salary will be revised to **${c.money(v.newSalary)}**.` : '',
      `In your new role${v.manager ? `, you will report to ${v.manager} and` : ', you'} will be responsible for the duties assigned to you by the management from time to time.`,
      'All other terms and conditions of your employment remain unchanged.',
      'Congratulations on your promotion. We are confident you will continue to perform with the same dedication.',
    ),
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ Transfer
  {
    id: 'transfer-letter',
    category: 'hr',
    title: 'Transfer Letter',
    description: 'Transfers an employee to another branch, location or department with the date of relieving and reporting.',
    keywords: ['transfer order', 'relocation', 'posting'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.text('fromLocation', 'Current location / department', { placeholder: 'e.g. Mumbai branch' }),
      F.text('toLocation', 'Transferred to', { required: true, placeholder: 'e.g. Bengaluru branch' }),
      F.date('effective', 'Report at new location on', true),
      F.text('manager', 'Report to', { placeholder: 'e.g. Branch Manager' }),
      F.area('allowance', 'Relocation support (optional)', { placeholder: 'e.g. Travel and 7 days hotel stay reimbursed' }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: (v) => `Transfer to ${v.toLocation}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `In view of business requirements, the management has decided to transfer you${v.fromLocation ? ` from ${v.fromLocation}` : ''} to **${v.toLocation}**. You are requested to report there on **${c.date(v.effective)}**${v.manager ? `, to ${v.manager}` : ''}.`,
      'Please hand over your current responsibilities and any company property in your charge before you are relieved.',
      v.allowance ? 'The company will provide the following relocation support:' : '',
      v.allowance ? c.bullets(v.allowance) : '',
      'Your designation, salary and other terms of employment remain unchanged.',
      'We wish you success in your new assignment.',
    ),
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, acknowledge receipt of this transfer order and will report as instructed.`,
  },

  // ------------------------------------------------------------------ Confirmation
  {
    id: 'confirmation-letter',
    category: 'hr',
    title: 'Confirmation of Employment',
    description: 'Confirms an employee in service after successful completion of the probation period.',
    keywords: ['probation completed', 'confirmation letter', 'permanent employee'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.date('joinDate', 'Date of joining'),
      F.date('effective', 'Confirmed with effect from', true),
      F.money('newSalary', 'Revised salary on confirmation (optional)'),
      F.text('notice', 'Notice period after confirmation', { default: '30 days' }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: () => 'Confirmation of employment',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `Further to your appointment${v.joinDate ? ` on ${c.date(v.joinDate)}` : ''} as ${v.designation}, we are pleased to inform you that you have successfully completed your probation period. You are confirmed in the services of ${c.company.name} with effect from **${c.date(v.effective)}**.`,
      v.newSalary ? `On confirmation, your monthly salary will be revised to **${c.money(v.newSalary)}**.` : '',
      `From the date of confirmation, the notice period applicable to you will be ${v.notice || '30 days'} or salary in lieu thereof. All other terms of your appointment remain unchanged.`,
      'We appreciate your performance during the probation period and look forward to your continued contribution.',
    ),
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ Probation extension
  {
    id: 'probation-extension-letter',
    category: 'hr',
    title: 'Probation Extension Letter',
    description: 'Extends an employee’s probation period, stating the reasons and the areas to improve.',
    keywords: ['probation extended', 'extension of probation'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.date('origEnd', 'Probation was due to end on'),
      F.text('extension', 'Extended by', { required: true, default: '3 months', half: true }),
      F.date('newEnd', 'New probation end date', true),
      F.area('areas', 'Areas to improve', { placeholder: 'One per line' }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: () => 'Extension of probation period',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `Your probation period${v.origEnd ? `, which was due to end on ${c.date(v.origEnd)},` : ''} has been reviewed. Based on the review, the management has decided to extend your probation by **${v.extension}**, up to **${c.date(v.newEnd)}**.`,
      v.areas ? 'During the extended period, you are expected to show clear improvement in the following areas:' : 'During the extended period, you are expected to show clear improvement in your performance and meet the expectations of your role.',
      v.areas ? c.bullets(v.areas) : '',
      'Your manager will support you and review your progress regularly. Your performance will be assessed again at the end of the extended period, and a decision on your confirmation will be taken then.',
      'All other terms of your appointment remain unchanged.',
    ),
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, acknowledge receipt of this letter.`,
  },

  // ------------------------------------------------------------------ Warning
  {
    id: 'warning-letter',
    category: 'hr',
    title: 'Warning Letter',
    description: 'Formal written warning to an employee for misconduct, poor attendance or performance.',
    keywords: ['disciplinary', 'misconduct', 'written warning', 'attendance'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.text('issue', 'Reason for warning', { required: true, placeholder: 'e.g. repeated late attendance' }),
      F.area('details', 'Details / incidents', { placeholder: 'Dates and facts, one per line' }),
      F.text('level', 'Warning', { type: 'select', options: ['First warning', 'Second warning', 'Final warning'], default: 'First warning', half: true }),
      F.area('expected', 'Improvement expected (optional)'),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: (v) => `${v.level || 'Warning'} — ${v.issue}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => {
      const final = v.level === 'Final warning';
      return P(
        `This letter is a ${(v.level || 'written warning').toLowerCase()} regarding **${v.issue}**.`,
        v.details ? 'It has been observed that:' : '',
        v.details ? c.bullets(v.details) : '',
        'This conduct is not acceptable and is against the rules and policies of the company. You have been made aware of the expected standards earlier.',
        v.expected ? 'You are required to:' : 'You are required to correct this immediately and ensure that it does not happen again.',
        v.expected ? c.bullets(v.expected) : '',
        final
          ? 'Please treat this as a final warning. Any repetition will lead to strict disciplinary action, which may include termination of your employment, without further notice.'
          : 'Any repetition will lead to further disciplinary action as per company policy, which may include termination of employment.',
        'A copy of this letter will be placed in your personnel file.',
      );
    },
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, acknowledge receipt of this warning letter.`,
    cc: () => ['Personnel file'],
  },

  // ------------------------------------------------------------------ Show cause
  {
    id: 'show-cause-notice',
    category: 'hr',
    title: 'Show Cause Notice',
    description: 'Asks an employee to explain in writing, within a deadline, why disciplinary action should not be taken.',
    keywords: ['explanation letter', 'disciplinary notice', 'misconduct', 'charge sheet'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.text('allegation', 'Alleged misconduct', { required: true, placeholder: 'e.g. unauthorised absence from duty' }),
      F.area('details', 'Facts / incidents', { required: true, placeholder: 'Dates and facts, one per line' }),
      F.text('replyWithin', 'Reply within', { default: '7 days', half: true }),
      F.text('replyTo', 'Submit reply to', { default: 'the HR Manager', half: true }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: (v) => `Show cause notice — ${v.allegation}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `It has been brought to the notice of the management that you have been involved in **${v.allegation}**. The details are as follows:`,
      c.bullets(v.details),
      'If true, these acts amount to misconduct under the rules of the company and the terms of your employment.',
      `You are hereby directed to explain in writing, within **${v.replyWithin || '7 days'}** of receipt of this notice, why disciplinary action should not be taken against you. Your written explanation should be submitted to ${v.replyTo || 'the HR Manager'}.`,
      'If no reply is received within the stipulated time, it will be presumed that you have no explanation to offer, and the management will take such action as it considers appropriate without further reference to you.',
      'This notice is issued without prejudice to any other action the company may take.',
    ),
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, acknowledge receipt of this notice.`,
    cc: () => ['Personnel file'],
  },

  // ------------------------------------------------------------------ Termination
  {
    id: 'termination-letter',
    category: 'hr',
    title: 'Termination Letter',
    description: 'Terminates an employee’s services with the reason, last working day, notice pay and handover instructions.',
    keywords: ['dismissal', 'termination of employment', 'separation letter', 'firing'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.address(),
      F.area('reason', 'Reason for termination', { required: true, placeholder: 'e.g. continued unsatisfactory performance despite warnings dated …' }),
      F.date('lastDay', 'Last working day / effective date', true, today),
      F.text('noticePay', 'Notice', { type: 'select', options: ['Salary in lieu of notice will be paid', 'Notice period to be served', 'Not applicable (misconduct)'], default: 'Salary in lieu of notice will be paid' }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', '), v.address],
    subject: () => 'Termination of employment',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `This is to inform you that your services with ${c.company.name} as ${v.designation} are terminated with effect from **${c.date(v.lastDay)}**.`,
      `This decision has been taken for the following reason: ${v.reason.trim().replace(/\.?$/, '.')}`,
      v.noticePay === 'Notice period to be served'
        ? 'You are required to serve your notice period as per your terms of employment up to the date mentioned above.'
        : v.noticePay === 'Not applicable (misconduct)'
          ? 'In view of the nature of the matter, no notice or salary in lieu of notice is applicable, in accordance with your terms of employment and applicable law.'
          : 'You will be paid salary in lieu of the notice period, in accordance with your terms of employment.',
      `Your full and final settlement, including salary up to your last working day${v.noticePay === 'Salary in lieu of notice will be paid' || !v.noticePay ? ', notice pay' : ''}, payment for any earned leave and ${statutoryDues(c)}, will be processed after you return all company property and complete the exit formalities.`,
      'Please hand over your ID card, keys, laptop, documents and any other company property to the HR department. You remain bound by the confidentiality obligations in your terms of employment.',
    ),
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, acknowledge receipt of this letter.`,
  },

  // ------------------------------------------------------------------ Resignation acceptance
  {
    id: 'resignation-acceptance-letter',
    category: 'hr',
    title: 'Resignation Acceptance Letter',
    description: 'Accepts an employee’s resignation and confirms the last working day and handover requirements.',
    keywords: ['resignation accepted', 'notice period', 'exit'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.date('resignDate', 'Resignation dated', true),
      F.date('lastDay', 'Last working day', true),
      F.text('handoverTo', 'Hand over charge to', { placeholder: 'e.g. Anil Kumar, Accounts Executive' }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: () => 'Acceptance of resignation',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `We acknowledge receipt of your letter dated ${c.date(v.resignDate)} resigning from the position of ${v.designation}. Your resignation has been accepted, and your last working day with the company will be **${c.date(v.lastDay)}**.`,
      `Before your last working day, please hand over all pending work, files and responsibilities${v.handoverTo ? ` to ${v.handoverTo}` : ' as directed by your manager'}, return all company property, and complete the exit formalities with the HR department.`,
      'Your full and final settlement will be processed as per company policy after completion of the clearance process. Your relieving and experience letters will be issued on your last working day, subject to clearance.',
      'We thank you for your contribution and wish you success in the future.',
    ),
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ F&F
  {
    id: 'full-final-settlement-letter',
    category: 'hr',
    title: 'Full & Final Settlement Letter',
    description: 'Statement of an exiting employee’s full and final settlement — earnings, deductions and net amount payable.',
    keywords: ['f&f', 'fnf', 'final settlement', 'dues', 'exit settlement'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.date('lastDay', 'Last working day', true),
      F.area('earnings', 'Earnings (one per line: item = amount)', { required: true, placeholder: 'Salary for 1–15 Nov = 22,500\nLeave encashment (8 days) = 12,000\nBonus = 5,000' }),
      F.area('deductions', 'Deductions (one per line: item = amount)', { placeholder: 'Notice pay shortfall = 10,000\nTax deducted = 2,000' }),
      F.text('payMode', 'Paid by', { placeholder: 'e.g. bank transfer to account ending 4421' }),
      F.date('payDate', 'Payment date'),
    ],
    to: (v) => [v.name, v.empId ? `Employee ID: ${v.empId}` : ''],
    subject: () => 'Full and final settlement',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => {
      const parse = (t) => lines(t).map((l) => {
        const m = l.match(/^(.*?)[=:\t]\s*([^=:\t]+)$/);
        return m ? [m[1].trim(), m[2].trim()] : [l, ''];
      });
      const earn = parse(v.earnings);
      const ded = parse(v.deductions);
      const sum = (rows) => rows.reduce((s, [, a]) => s + (Number.isNaN(num(a)) ? NaN : num(a)), 0);
      const te = sum(earn);
      const td = ded.length ? sum(ded) : 0;
      const rows = ['| Particulars | Amount |'];
      earn.forEach(([l, a]) => rows.push(`| ${l} | ${a ? c.money(amt(a)) : ''} |`));
      if (!Number.isNaN(te) && earn.length) rows.push(`| Total earnings | ${c.money(te)} |`);
      ded.forEach(([l, a]) => rows.push(`| Less: ${l} | ${a ? c.money(amt(a)) : ''} |`));
      if (ded.length && !Number.isNaN(td)) rows.push(`| Total deductions | ${c.money(td)} |`);
      const net = !Number.isNaN(te) && !Number.isNaN(td) ? te - td : NaN;
      if (!Number.isNaN(net)) rows.push(`| Net amount payable | ${c.money(net)} |`);
      return P(
        `Further to your separation from ${c.company.name} on ${c.date(v.lastDay)}, your full and final settlement has been computed as follows:`,
        rows.join('\n'),
        !Number.isNaN(net) ? `The net amount of **${c.money(net)}** (${c.words(net)})${v.payMode ? ` has been paid by ${v.payMode}` : ' will be paid to you'}${v.payDate ? ` on ${c.date(v.payDate)}` : ''}.` : (v.payMode ? `The net amount has been paid by ${v.payMode}${v.payDate ? ` on ${c.date(v.payDate)}` : ''}.` : ''),
        `Any ${statutoryDues(c)} will be settled separately through the applicable process, if not included above.`,
        'Please sign the acknowledgement below and return a copy to the HR department. If you have any query about this statement, please contact us within 15 days.',
      );
    },
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, confirm that I have received the above amount in full and final settlement of all my dues from the company, and I have no further claim against the company in respect of my employment, except as stated above.`,
  },

  // ------------------------------------------------------------------ Internship offer
  {
    id: 'internship-offer-letter',
    category: 'hr',
    title: 'Internship Offer Letter',
    description: 'Offers an internship with role, duration, stipend, mentor and basic conditions.',
    keywords: ['intern', 'internship', 'trainee', 'stipend', 'student'],
    layout: 'letter',
    fields: [
      F.name('Intern name', 'e.g. Aarav Shah'),
      F.text('college', 'College / institution', { placeholder: 'e.g. ABC College of Commerce' }),
      F.text('role', 'Internship role', { required: true, placeholder: 'e.g. Marketing Intern' }),
      F.date('start', 'Start date', true),
      F.text('duration', 'Duration', { required: true, default: '3 months', half: true }),
      F.money('stipend', 'Monthly stipend (blank if unpaid)'),
      F.text('mentor', 'Mentor / reporting to', { placeholder: 'e.g. Neha Gupta, Marketing Manager' }),
      F.text('hours', 'Working hours', { default: '10:00 am to 6:00 pm, Monday to Friday' }),
    ],
    to: (v) => [v.name, v.college],
    subject: (v) => `Internship offer — ${v.role}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `We are pleased to offer you an internship with ${c.company.name} as **${v.role}** for a period of **${v.duration}**, starting on **${c.date(v.start)}**.`,
      [
        v.stipend ? `- Stipend: ${c.money(v.stipend)} per month, subject to attendance and applicable tax deduction` : '- Stipend: this is an unpaid internship',
        v.mentor ? `- Mentor: ${v.mentor}` : '',
        v.hours ? `- Working hours: ${v.hours}` : '',
      ].filter(Boolean).join('\n'),
      'During the internship you will be expected to:',
      [
        '1. Follow company rules, timings and instructions of your mentor.',
        '2. Keep all information about the company, its customers and its work strictly confidential, during and after the internship.',
        '3. Return all company material and data at the end of the internship.',
      ].join('\n'),
      'This internship is a learning opportunity and does not constitute an offer of employment. Either party may end the internship early with one week’s notice. On successful completion, you will receive an internship certificate.',
      'Please sign and return a copy of this letter to confirm your acceptance. We look forward to working with you.',
    ),
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, accept this internship offer and the conditions stated above.`,
  },

  // ------------------------------------------------------------------ Internship certificate
  {
    id: 'internship-certificate',
    category: 'hr',
    title: 'Internship Completion Certificate',
    description: 'Certifies that a student or trainee has completed an internship, with the period, role and project.',
    keywords: ['intern certificate', 'internship completion', 'student'],
    layout: 'certificate',
    fields: [
      F.name('Intern name', 'e.g. Aarav Shah'),
      F.gender(),
      F.text('college', 'College / institution', { placeholder: 'e.g. ABC College of Commerce' }),
      F.text('role', 'Role / department', { required: true, placeholder: 'e.g. Marketing Intern' }),
      F.date('from', 'From', true),
      F.date('to', 'To', true),
      F.area('project', 'Project / work done (optional)', { placeholder: 'One per line' }),
    ],
    subject: (v) => `Internship certificate — ${v.name}`,
    salutation: () => 'To whom it may concern',
    body: (v, c) => P(
      `This is to certify that **${who(v)}**${v.college ? `, a student of ${v.college},` : ''} has successfully completed an internship with ${c.company.name} as **${v.role}** from **${c.date(v.from)}** to **${c.date(v.to)}**.`,
      v.project ? `During the internship, ${subj(v, c)} worked on:` : '',
      v.project ? c.bullets(v.project) : '',
      `We found ${pron(v, c)} sincere, punctual and eager to learn. We wish ${pron(v, c)} all the best for ${poss(v, c)} future.`,
    ),
    closing: 'For and on behalf of',
  },

  // ------------------------------------------------------------------ Training certificate
  {
    id: 'training-certificate',
    category: 'hr',
    title: 'Training Completion Certificate',
    description: 'Certifies that a participant has completed a training programme, with the programme name, dates and duration.',
    keywords: ['course certificate', 'training', 'workshop', 'skill'],
    layout: 'certificate',
    fields: [
      F.name('Participant name'),
      F.gender(),
      F.text('programme', 'Training programme', { required: true, placeholder: 'e.g. Tally Prime & GST Accounting' }),
      F.date('from', 'From', true),
      F.date('to', 'To'),
      F.text('hours', 'Duration', { placeholder: 'e.g. 40 hours', half: true }),
      F.text('grade', 'Grade / result', { placeholder: 'e.g. A, or Passed', half: true }),
      F.area('topics', 'Topics covered (optional)', { placeholder: 'One per line' }),
    ],
    subject: (v) => `Training certificate — ${v.name}`,
    salutation: () => '',
    body: (v, c) => P(
      `This is to certify that **${who(v)}** has successfully completed the training programme **${v.programme}** conducted by ${c.company.name} ${v.to ? `from ${c.date(v.from)} to ${c.date(v.to)}` : `on ${c.date(v.from)}`}${v.hours ? `, comprising ${v.hours} of instruction` : ''}.`,
      v.topics ? 'The programme covered:' : '',
      v.topics ? c.bullets(v.topics) : '',
      v.grade ? `${cap(subj(v, c))} completed the programme with **${v.grade}**.` : '',
      `We wish ${pron(v, c)} success in applying these skills.`,
    ),
    closing: 'For and on behalf of',
  },

  // ------------------------------------------------------------------ Appreciation
  {
    id: 'appreciation-letter',
    category: 'hr',
    title: 'Appreciation Letter',
    description: 'Recognises an employee for outstanding work, a completed project or exceptional effort.',
    keywords: ['recognition', 'thank you employee', 'commendation', 'award'],
    layout: 'letter',
    fields: [
      F.name(),
      F.designation('Designation', false),
      F.text('achievement', 'Appreciated for', { required: true, placeholder: 'e.g. completing the year-end audit ahead of schedule' }),
      F.area('details', 'What made it stand out (optional)'),
      F.text('reward', 'Reward (optional)', { placeholder: 'e.g. a gift voucher of ₹5,000' }),
    ],
    to: (v) => [v.name, v.designation],
    subject: () => 'Letter of appreciation',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `On behalf of the management of ${c.company.name}, I would like to express our sincere appreciation for ${v.achievement.trim().replace(/\.$/, '')}.`,
      v.details ? v.details.trim() : 'Your commitment, initiative and attention to detail have made a real difference to the team and to our customers.',
      v.reward ? `As a token of our appreciation, we are pleased to present you with ${v.reward.trim().replace(/\.$/, '')}.` : '',
      'Your efforts set an excellent example for your colleagues. Thank you, and keep up the good work.',
    ),
    closing: 'With best wishes,',
    cc: () => ['Personnel file'],
  },

  // ------------------------------------------------------------------ Bonus / incentive
  {
    id: 'bonus-letter',
    category: 'hr',
    title: 'Bonus / Incentive Letter',
    description: 'Informs an employee of a bonus or incentive payout, its basis and the payment date.',
    keywords: ['incentive', 'bonus', 'performance pay', 'festival bonus', 'commission'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.text('type', 'Type', { type: 'select', options: ['Performance bonus', 'Annual bonus', 'Festival bonus', 'Sales incentive', 'Special incentive'], default: 'Performance bonus', half: true }),
      F.money('amount', 'Amount', true),
      F.text('period', 'For the period', { placeholder: 'e.g. financial year 2025-26' }),
      F.text('basis', 'Basis (optional)', { placeholder: 'e.g. achieving 120% of your sales target' }),
      F.text('payWith', 'Paid with', { default: 'your salary for this month' }),
    ],
    to: (v) => [v.name, v.empId ? `Employee ID: ${v.empId}` : ''],
    subject: (v) => `${v.type || 'Bonus'}${v.period ? ` — ${v.period}` : ''}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `We are pleased to inform you that you have been awarded a ${(v.type || 'bonus').toLowerCase()} of **${c.money(v.amount)}** (${c.words(v.amount)})${v.period ? ` for ${v.period}` : ''}${v.basis ? `, in recognition of ${v.basis.trim().replace(/\.$/, '')}` : ''}.`,
      `The amount will be paid ${v.payWith ? `along with ${v.payWith}` : 'with your next salary'}, subject to deduction of applicable taxes.`,
      'This payment is discretionary and does not form part of your fixed salary or create an entitlement to similar payments in future. Please keep this information confidential.',
      'Thank you for your hard work and contribution. We look forward to your continued success.',
    ),
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ Employee NOC
  {
    id: 'employee-noc',
    category: 'hr',
    title: 'No Objection Certificate (Employee)',
    description: 'NOC for an employee applying for a visa, foreign travel, higher studies or a passport.',
    keywords: ['noc', 'visa', 'travel', 'higher studies', 'passport', 'embassy'],
    layout: 'certificate',
    fields: [
      F.name(),
      F.gender(),
      F.empId(),
      F.designation(),
      F.date('joinDate', 'Employed since', true),
      F.text('purpose', 'NOC for', { type: 'select', options: ['Visa / foreign travel', 'Higher studies', 'Passport application', 'Other'], default: 'Visa / foreign travel' }),
      F.text('details', 'Details', { placeholder: 'e.g. tourist visa to Singapore, 10–20 Jan 2027' }),
      F.text('leave', 'Leave sanctioned (optional)', { placeholder: 'e.g. from 10 Jan 2027 to 20 Jan 2027' }),
    ],
    subject: (v) => `No objection certificate — ${v.name}`,
    salutation: () => 'To whom it may concern',
    body: (v, c) => {
      const purpose = {
        'Visa / foreign travel': 'travelling abroad',
        'Higher studies': 'pursuing higher studies',
        'Passport application': 'applying for a passport',
      }[v.purpose] || 'the purpose stated below';
      return P(
        `This is to certify that **${who(v)}**${v.empId ? ` (Employee ID ${v.empId})` : ''} is employed with ${c.company.name} as **${v.designation}** since **${c.date(v.joinDate)}**.`,
        `The company has no objection to ${poss(v, c)} ${purpose}${v.details ? `: ${v.details.trim().replace(/\.$/, '')}` : ''}.`,
        v.leave ? `${cap(subj(v, c))} ${v.gender === 'Mx.' || !v.gender ? 'have' : 'has'} been granted leave ${v.leave.trim().replace(/\.$/, '')} and will resume duties on ${poss(v, c)} return.` : '',
        v.purpose === 'Higher studies' ? '' : `All expenses for the trip will be borne by ${pron(v, c)}${v.purpose === 'Visa / foreign travel' ? '' : ', where applicable'}.`,
        `This certificate is issued at ${poss(v, c)} request and the company accepts no financial or other liability arising from it.`,
      );
    },
    closing: 'For and on behalf of',
  },

  // ------------------------------------------------------------------ Address proof
  {
    id: 'address-proof-letter',
    category: 'hr',
    title: 'Address Proof Letter (Employee)',
    description: 'Confirms an employee’s residential address as per company records, for banks, telecom or utility applications.',
    keywords: ['address certificate', 'residence proof', 'bank account opening', 'kyc'],
    layout: 'letter',
    fields: [
      F.text('recipient', 'Addressed to', { placeholder: 'e.g. The Branch Manager, XYZ Bank (or leave blank)' }),
      F.name(),
      F.gender(),
      F.empId(),
      F.designation(),
      F.area('resAddress', 'Residential address', { required: true }),
      F.text('purpose', 'Purpose', { placeholder: 'e.g. opening a salary account' }),
    ],
    to: (v) => (v.recipient ? [v.recipient] : []),
    subject: (v) => `Address confirmation — ${v.name}`,
    salutation: (v) => (v.recipient ? 'Dear Sir/Madam,' : 'To whom it may concern'),
    body: (v, c) => P(
      `This is to certify that **${who(v)}**${v.empId ? ` (Employee ID ${v.empId})` : ''} is employed with ${c.company.name} as **${v.designation}**.`,
      `As per our records, ${poss(v, c)} residential address is:`,
      `**${lines(v.resAddress).join(', ')}**`,
      `This letter is issued at ${poss(v, c)} request${v.purpose ? ` for the purpose of ${v.purpose.trim().replace(/\.$/, '')}` : ''}, based on the information provided by ${pron(v, c)} to the company.`,
    ),
    closing: 'Yours faithfully,',
  },

  // ------------------------------------------------------------------ Leave approval
  {
    id: 'leave-approval-letter',
    category: 'hr',
    title: 'Leave Approval Letter',
    description: 'Approves an employee’s leave application with the type of leave, dates and date of rejoining.',
    keywords: ['leave sanction', 'leave sanctioned', 'maternity leave', 'annual leave'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.text('type', 'Type of leave', { type: 'select', options: ['Annual / earned leave', 'Sick leave', 'Casual leave', 'Maternity leave', 'Paternity leave', 'Leave without pay', 'Special leave'], default: 'Annual / earned leave' }),
      F.date('from', 'From', true),
      F.date('to', 'To', true),
      F.text('days', 'Number of days', { half: true }),
      F.date('rejoin', 'To rejoin on'),
      F.date('appliedOn', 'Application dated'),
    ],
    to: (v) => [v.name, v.empId ? `Employee ID: ${v.empId}` : ''],
    subject: () => 'Approval of leave',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `With reference to your leave application${v.appliedOn ? ` dated ${c.date(v.appliedOn)}` : ''}, we are pleased to inform you that your ${(v.type || 'leave').toLowerCase()} has been sanctioned from **${c.date(v.from)}** to **${c.date(v.to)}**${v.days ? ` (${v.days} days)` : ''}.`,
      v.rejoin ? `You are expected to resume duty on **${c.date(v.rejoin)}**.` : 'You are expected to resume duty on the next working day after your leave ends.',
      'Please ensure that your work is handed over before you proceed on leave. If you need to extend your leave for any reason, apply in advance; unauthorised absence beyond the approved period will be treated as per company policy.',
      v.type === 'Maternity leave' || v.type === 'Paternity leave' ? 'Our warm wishes to you and your family.' : '',
    ),
    closing: 'Yours sincerely,',
  },

  // ------------------------------------------------------------------ Character certificate
  {
    id: 'character-certificate',
    category: 'hr',
    title: 'Character Certificate',
    description: 'Certifies the good character and conduct of a current or former employee.',
    keywords: ['conduct certificate', 'good conduct', 'character reference'],
    layout: 'certificate',
    fields: [
      F.name('Name'),
      F.gender(),
      F.text('relation', 'Son / daughter / spouse of (optional)', { placeholder: 'e.g. S/o Ramesh Kumar' }),
      F.designation('Designation', false),
      F.text('knownFor', 'Known to us for', { placeholder: 'e.g. 4 years' }),
      F.text('purpose', 'Purpose (optional)', { placeholder: 'e.g. police verification' }),
    ],
    subject: (v) => `Character certificate — ${v.name}`,
    salutation: () => 'To whom it may concern',
    body: (v, c) => P(
      `This is to certify that **${who(v)}**${v.relation ? `, ${v.relation},` : ''} ${v.designation ? `has been associated with ${c.company.name} as ${v.designation}` : `is known to ${c.company.name}`}${v.knownFor ? ` and has been known to us for ${v.knownFor}` : ''}.`,
      `To the best of our knowledge, ${subj(v, c)} ${v.gender === 'Mx.' || !v.gender ? 'bear' : 'bears'} a good moral character. We are not aware of ${pron(v, c)} having been involved in any unlawful activity, and ${poss(v, c)} conduct with us has been honest and disciplined.`,
      v.purpose ? `This certificate is issued at ${poss(v, c)} request for ${v.purpose.trim().replace(/\.$/, '')}.` : `This certificate is issued at ${poss(v, c)} request.`,
      `We wish ${pron(v, c)} success in life.`,
    ),
    closing: 'For and on behalf of',
  },

  // ------------------------------------------------------------------ Retirement
  {
    id: 'retirement-letter',
    category: 'hr',
    title: 'Retirement Letter',
    description: 'Confirms an employee’s retirement on superannuation, thanks them for their service and explains the settlement of dues.',
    keywords: ['superannuation', 'retirement', 'farewell'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.designation(),
      F.date('joinDate', 'Date of joining'),
      F.date('retireDate', 'Date of retirement', true),
      F.text('age', 'Retirement age', { placeholder: 'e.g. 58', half: true }),
    ],
    to: (v) => [v.name, [v.designation, v.empId ? `Employee ID: ${v.empId}` : ''].filter(Boolean).join(', ')],
    subject: () => 'Retirement from service',
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => P(
      `As per company records${v.age ? ` and on attaining the age of superannuation of ${v.age} years` : ' and the retirement policy of the company'}, you will retire from the services of ${c.company.name} on **${c.date(v.retireDate)}**.`,
      v.joinDate ? `You joined the company on ${c.date(v.joinDate)}, and over these years you have made a valuable contribution to its growth. The management places on record its deep appreciation of your loyal and dedicated service.` : 'The management places on record its deep appreciation of your loyal and dedicated service.',
      `Your retirement dues, including salary up to the date of retirement, leave encashment and ${statutoryDues(c)}, will be settled as per company policy and applicable law. Please hand over your charge and company property and complete the clearance formalities with the HR department before your last working day.`,
      'We wish you good health, happiness and a fulfilling retired life.',
    ),
    closing: 'With warm regards,',
  },

  // ------------------------------------------------------------------ Salary advance / loan
  {
    id: 'salary-advance-letter',
    category: 'hr',
    title: 'Employee Loan / Salary Advance Sanction Letter',
    description: 'Sanctions a loan or salary advance to an employee with the repayment schedule and recovery from salary.',
    keywords: ['salary advance', 'staff loan', 'employee loan', 'emi', 'recovery'],
    layout: 'letter',
    fields: [
      F.name(),
      F.empId(),
      F.text('type', 'Type', { type: 'select', options: ['Salary advance', 'Employee loan'], default: 'Salary advance', half: true }),
      F.money('amount', 'Amount sanctioned', true),
      F.date('appliedOn', 'Application dated'),
      F.text('instalments', 'Number of monthly instalments', { required: true, type: 'number', default: '3', half: true }),
      F.text('startMonth', 'Recovery starts from (month)', { placeholder: 'e.g. January 2027' }),
      F.text('interest', 'Interest', { default: 'Interest-free' }),
    ],
    to: (v) => [v.name, v.empId ? `Employee ID: ${v.empId}` : ''],
    subject: (v) => `Sanction of ${(v.type || 'salary advance').toLowerCase()}`,
    salutation: (v) => `Dear ${v.name},`,
    body: (v, c) => {
      const a = num(v.amount);
      const n = num(v.instalments);
      const emi = !Number.isNaN(a) && !Number.isNaN(n) && n > 0 ? Math.round((a / n) * 100) / 100 : NaN;
      return P(
        `With reference to your application${v.appliedOn ? ` dated ${c.date(v.appliedOn)}` : ''}, the management is pleased to sanction you a ${(v.type || 'salary advance').toLowerCase()} of **${c.money(v.amount)}** (${c.words(v.amount)}) on the following terms:`,
        [
          `1. The amount will be recovered from your salary in ${v.instalments} equal monthly instalments${Number.isNaN(emi) ? '' : ` of ${c.money(emi)} each`}${v.startMonth ? `, starting from the salary for ${v.startMonth}` : ', starting from your next salary'}.`,
          `2. ${v.interest && !/^interest[- ]free$/i.test(v.interest.trim()) ? `Interest: ${v.interest.trim()}.` : 'The amount is interest-free.'}`,
          '3. If you leave the company before full repayment, the outstanding balance will be recovered from your full and final settlement, and any shortfall must be paid by you before you are relieved.',
          '4. You may repay the balance early at any time.',
        ].join('\n'),
        'Please sign below to confirm your acceptance of these terms and your authorisation for recovery from your salary.',
      );
    },
    closing: 'Yours sincerely,',
    acceptance: (v) => `I, ${v.name}, accept the above terms and authorise the company to recover the amount from my salary and, if applicable, from my full and final settlement.`,
  },
];
