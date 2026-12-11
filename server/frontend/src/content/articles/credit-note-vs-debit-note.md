---
title: Credit Note vs Debit Note: When to Use Each
description: Credit note vs debit note under GST and in general accounting: who issues each, when, required contents, time limits, and examples for returns and billing errors.
date: 2026-08-12
updated: 2026-12-05
category: Invoicing
tags: credit note, debit note, gst, sales return, invoice correction
readingTime: 7
---
You sent an invoice, and something changed. The customer returned three cartons. You forgot to bill freight. The agreed discount was missed. The GST rate was wrong. You cannot edit an issued invoice, so you fix it with a note.

The simplest way to remember the credit note vs debit note difference:

- **Credit note** → reduces what the customer owes (value or tax goes **down**).
- **Debit note** → increases what the customer owes (value or tax goes **up**).

That is the GST meaning in India, and it is how most VAT systems treat them too. There is one complication, which we will get to: in everyday Indian business, buyers also "issue debit notes" to suppliers for purchase returns. Both usages are common, and knowing which one you are dealing with saves confusion.

## Credit note: when the invoice was too high

Under Section 34 of the CGST Act, a registered supplier issues a credit note when:

- The taxable value or tax charged on the invoice was more than it should have been.
- Goods are returned by the customer.
- Goods or services supplied are found to be deficient.

Typical cases in a small business:

- **Sales return.** Kaveri Traders invoiced 50 mixer grinders; the customer returned 3 damaged ones.
- **Post-sale discount.** A year-end volume discount agreed before the sale and linked to specific invoices.
- **Wrong rate.** You billed 18% GST on an item that attracts 5%.
- **Overbilling.** Rate on the invoice was ₹1,200 instead of the quoted ₹1,150.

## Debit note: when the invoice was too low

A supplier issues a debit note (sometimes called a supplementary invoice) when:

- The taxable value or tax on the invoice was less than it should have been.
- Extra charges come up after invoicing, like freight or packing agreed but not billed.
- The price was revised upward under the contract, for example a price escalation clause.

## The other "debit note": the buyer's version

Walk into many Indian trading offices and you will hear "we sent them a debit note" from the **buyer** side. In general accounting, a buyer who returns goods or claims a deduction raises a debit note on the supplier, meaning "we are debiting your account".

Under GST, that buyer's debit note is a commercial document only. The supplier still has to issue a **GST credit note** for the return to reduce tax properly. So in a purchase return:

1. Buyer raises a debit note (internal or commercial) to tell the supplier.
2. Supplier issues a GST credit note against the original invoice.
3. Both adjust their books; the supplier reports the credit note in GSTR-1, and the buyer reverses the input tax credit.

If you only remember one thing from this article: for GST purposes, both credit notes and debit notes are issued by the **supplier**.

## Credit note vs debit note: comparison table

| | Credit note | Debit note (GST) |
|---|---|---|
| Effect on amount due | Reduces | Increases |
| Effect on supplier's GST liability | Reduces | Increases |
| Effect on buyer's input tax credit | Reverses part of it | Adds to it |
| Common reasons | Returns, overbilling, discount, deficiency | Underbilling, extra charges, price revision |
| Who issues (GST) | Supplier | Supplier |
| Must reference original invoice? | Yes | Yes |
| Time limit (India) | Yes, see below | No limit to issue, but ITC claim has a deadline |

## What a credit or debit note must contain

Under GST rules the note needs essentially the same core details as an invoice:

- Supplier's name, address and GSTIN.
- Nature of the document ("Credit Note" or "Debit Note").
- A consecutive serial number (max 16 characters, unique for the financial year) and date.
- Recipient's name, address and GSTIN.
- Number and date of the original invoice(s).
- Value of goods or services, tax rate and amount being credited or debited.
- Signature.

Use separate number series for credit notes (`CN-`) and debit notes (`DN-`). Our guide on [invoice numbering best practices](/articles/invoice-numbering-best-practices) has tips. If you are under e-invoicing, credit and debit notes for B2B supplies must also be reported to the IRP, just like invoices. See [e-invoicing and e-way bill basics](/articles/e-invoicing-and-e-way-bill-basics).

## Time limit for credit notes in India

Since the Finance Act 2022 amendment (effective 1 October 2022), a credit note for supplies in a financial year must be declared in your return **by 30 November following the end of that financial year, or the date you file the annual return, whichever is earlier**. After that, you cannot reduce your tax liability through it, even though you can still settle the commercial amount with the customer.

So a return in December 2026 of goods invoiced in February 2026 (FY 2025-26) is past the deadline for a GST credit note. Commercially you may still refund or adjust, but without a GST reduction.

Debit notes do not have the same issue deadline, but the buyer's input tax credit on them must be claimed within the limit under Section 16(4). The text of Section 34 is on the [CBIC GST site](https://cbic-gst.gov.in); check the current version before applying a deadline to a large adjustment.

## Worked examples

**Credit note for a return**

Original invoice INV/26-27/0198, 50 units at ₹3,200, IGST 18%. Customer returns 3 units.

| Description | Qty | Rate (₹) | Taxable (₹) | IGST 18% (₹) | Total (₹) |
|---|---|---|---|---|---|
| Mixer grinder 750W – returned (damaged in transit) | 3 | 3,200 | 9,600 | 1,728 | 11,328 |

Credit Note CN/26-27/0014 against INV/26-27/0198. Customer's balance reduces by ₹11,328.

**Debit note for unbilled freight**

Same invoice, agreed freight of ₹2,000 left out. Debit Note DN/26-27/0005: freight ₹2,000, IGST 18% ₹360, total ₹2,360.

## Outside India

- **UK**: HMRC accepts credit notes to correct VAT invoices; they must reference the original invoice and show the VAT adjusted. See our [UK VAT invoice requirements](/articles/vat-invoice-requirements-uk).
- **UAE**: Tax credit notes are covered under the UAE VAT rules with their own required fields.
- **USA**: No federal VAT, so credit memos and debit memos are commercial and accounting documents. Sales tax refunds on returns follow state rules.

## Keeping it tidy

The biggest headache with notes is not issuing them but matching them later. Always reference the original invoice, keep notes in separate series, and update the customer's ledger the same day. A [customer ledger](/articles/how-to-manage-customer-ledger) that shows invoices, notes and payments together makes month-end reconciliation much faster. DocGen handles credit and debit notes as their own document types, linked to the invoice they correct ([free trial](/free-download)).

## Frequently asked questions

### Can I just cancel the invoice instead of issuing a credit note?

You can cancel an invoice before the goods move or the service is provided, and before it is reported in your return (and within the IRP's cancellation window if e-invoicing applies). After that, use a credit note.

### Can one credit note cover several invoices?

Yes. GST allows a single credit or debit note to cover more than one invoice, as long as all the invoice numbers are referenced.

### Who issues a credit note, the buyer or the seller?

Under GST, the seller (supplier). A buyer may send a debit note to request one, but only the supplier's credit note reduces the GST.

### Does a credit note need GST if the original invoice had GST?

Yes. The note should show the tax being reversed at the same rate and tax head (CGST/SGST or IGST) as the original invoice.
