---
title: Invoice Numbering Best Practices for Small Business
description: Invoice numbering best practices: sequential series, GST's 16-character rule, yearly resets, prefixes per branch and document type, and fixing gaps or duplicates.
date: 2026-09-23
updated: 2026-12-06
category: Invoicing
tags: invoice number, invoice numbering, gst rule 46, invoice series, bookkeeping
readingTime: 6
---
Invoice numbers look like a detail until an auditor asks why INV-0217 is missing, or a customer pays "invoice 45" and you have three of them. A good numbering system takes five minutes to set up and then quietly does its job for years. These invoice numbering best practices apply whether you bill from a spreadsheet, an app or a carbon-copy book.

## Invoice numbering best practices: the non-negotiables

Whatever country you are in, three rules hold:

1. **Every invoice number is unique.** No two invoices in the same series ever share a number.
2. **Numbers run in sequence.** 101, 102, 103. Not 101, 105, 103.
3. **You never delete or reuse a number.** A cancelled invoice keeps its number and is marked cancelled.

Tax authorities like sequential numbering because gaps can hint at unreported sales. Your accountant likes it because it makes reconciliation possible.

## What the law says in India

Under Rule 46(b) of the CGST Rules, a tax invoice must have:

> a consecutive serial number not exceeding sixteen characters, in one or multiple series, containing alphabets or numerals or special characters – hyphen or dash and slash – and any combination thereof, unique for a financial year.

In plain language:

- **Max 16 characters**, including prefixes and separators.
- **Allowed characters**: letters, digits, `-` and `/`. No spaces, underscores, dots or `#`.
- **Multiple series are allowed**, for example one per branch or per business line.
- **Unique within a financial year** (April to March) for that GSTIN.

You also report the number ranges you used in the "Documents issued" table of GSTR-1, including how many were cancelled. That is one more reason to keep numbering clean. The rule text is on the [CBIC GST site](https://cbic-gst.gov.in).

Elsewhere: UK VAT rules require a unique sequential number for each invoice; UAE tax invoices need a unique sequential number too. US law has no single format rule, but sequential numbering is still standard practice and expected by auditors.

## Choosing a format

A practical format has three parts: **prefix, year, running number**.

| Format | Example | Length | Good for |
|---|---|---|---|
| Simple running | `1045` | 4 | Very small businesses, one series |
| Prefix + number | `INV-01045` | 9 | Most small businesses |
| Prefix + FY + number | `INV/26-27/0145` | 14 | Indian GST businesses that reset each April |
| Branch + FY + number | `PUN/26-27/0145` | 14 | Multiple branches under one GSTIN |
| Type + FY + number | `CN/26-27/0012` | 13 | Credit notes and other document types |

Check the length before you commit. `MEHTA-INT/2026-27/00145` looks tidy but is 23 characters, too long for a GST invoice.

### Should the number reset every year?

In India, yes, it is common and convenient to restart at 1 each April, with the financial year in the number so that `INV/25-26/0001` and `INV/26-27/0001` stay distinct. Without the year in the number, two invoices in different years would share a number, which is allowed under the "unique for a financial year" wording but confuses everyone.

Outside India, many businesses never reset and just keep counting. Either is fine if each number is unique.

### Padding with zeros

`0001` sorts correctly in a spreadsheet; `1` next to `10` does not. Pad to the number of digits you expect in a year: four digits covers up to 9,999 invoices.

## Separate series for each document type

Use different prefixes for different documents. This stops a quotation from "using up" an invoice number and creating a gap.

| Document | Suggested prefix |
|---|---|
| Tax invoice | `INV` |
| Bill of supply | `BOS` |
| Quotation | `QT` |
| Estimate | `EST` |
| Proforma invoice | `PI` |
| Delivery challan | `DC` |
| Credit note | `CN` |
| Debit note | `DN` |
| Payment receipt | `RCT` |
| Purchase order | `PO` |

Only tax invoices, bills of supply, credit and debit notes, receipt vouchers and similar GST documents are subject to the numbering rule, but giving every document its own series makes your filing tidier. See [quotation vs estimate vs proforma invoice](/articles/quotation-vs-estimate-vs-proforma-invoice) for which pre-sale document is which.

## Handling cancellations, gaps and mistakes

**Cancelled invoice.** Keep the number, mark the invoice "Cancelled", keep all copies, and do not reissue that number. In GSTR-1's documents issued table it is counted as cancelled. If e-invoicing applies, cancellation on the IRP is allowed only within its time window (24 hours at the time of writing); after that, use a credit note.

**Wrong amount on an issued invoice.** Do not change the invoice. Issue a credit or debit note with its own number. Our [credit note vs debit note](/articles/credit-note-vs-debit-note) guide explains which.

**Accidental gap** (you skipped from 0145 to 0147). Do not backfill 0146 with a later invoice dated earlier. Leave a note in your records explaining the gap, and report it in the documents issued table as appropriate. Your accountant can tell you how they want it recorded.

**Duplicate number** (two invoices numbered 0150). The second one is the problem. Cancel it with a note and reissue the sale on the next free number, or correct through your accountant if both have already been reported.

## Multiple people, multiple devices

Duplicates usually come from two people billing at the same time from separate spreadsheets, or from a laptop and a phone that do not share a counter. Fixes:

- One billing system, one counter, whenever possible.
- If you must bill from two places, give each its own series (`SHOP/26-27/…` and `SITE/26-27/…`).
- Never copy an old invoice file and "just change the details"; the old number travels with it. This is one of the [common invoice mistakes](/articles/common-invoice-mistakes) we see most.

## Let software handle it

Manual numbering is where most small-business invoicing errors begin. Billing software assigns the next number automatically, keeps separate series per document type, and refuses duplicates. DocGen's desktop app, for example, gives each of its document types its own prefix and numbering (`INV-00001` style by default, customisable), and works offline on Windows, macOS and Linux ([try it free](/free-download)). If you are deciding whether to move off spreadsheets, read [Excel vs billing software](/articles/excel-vs-billing-software).

## A quick setup checklist

- [ ] Choose a format under 16 characters (India) with prefix, FY and padded number.
- [ ] Create separate prefixes for each document type.
- [ ] Decide whether to reset yearly, and set a reminder for 1 April.
- [ ] Write down the rule: no deletion, no reuse, cancellations marked.
- [ ] Use one system per series.

## Frequently asked questions

### Can I start invoice numbers from any number?

Yes. Starting at 1001 instead of 1 is common and perfectly legal, as long as numbers then run consecutively and stay unique.

### Can I use the date as the invoice number?

You can include the date, for example `20261215-01`, but it gets long and fiddly. Under the GST 16-character limit, a shorter FY-based format is usually more practical.

### Do I need a separate invoice series for B2B and B2C?

It is not required. Some businesses do it to make GST returns easier to prepare, which is fine as long as each series is unique and consecutive.

### Is it a problem if my invoice numbers have gaps?

Gaps should be explainable. Cancelled invoices are normal; unexplained gaps may draw questions during audits or assessments.
