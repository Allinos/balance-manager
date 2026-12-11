---
title: GST Invoice Format Rules: Mandatory Fields (Rule 46)
description: GST invoice format rules under CGST Rule 46: every mandatory field on a tax invoice, HSN digits, the ₹50,000 rule, copies, time limits and e-invoices.
date: 2026-12-03
updated: 2026-12-10
category: GST & Tax
tags: GST invoice format, Rule 46, tax invoice, GST rules, mandatory fields
readingTime: 9
---
There is no single government-designed GST invoice. You can use any layout, any software, even a printed bill book. What the law fixes is the content. The GST invoice format rules are set out mainly in Rule 46 of the CGST Rules, 2017, read with Section 31 of the CGST Act, and if your invoice carries every applicable field, its design is up to you.

This guide lists those fields in plain language, with the related rules on HSN codes, copies, timing and e-invoicing. Rules are amended from time to time, so check the current text on the [CBIC GST portal](https://cbic-gst.gov.in/) or with your CA before relying on any detail.

## The mandatory fields of a GST tax invoice

Rule 46 requires a tax invoice issued by a registered person to contain the following particulars, as applicable:

1. **Supplier's name, address and GSTIN.**
2. **A consecutive serial number**, not exceeding 16 characters, in one or multiple series, using letters, numbers and the special characters hyphen (-) and slash (/), **unique for a financial year**.
3. **Date of issue.**
4. **Recipient's name, address and GSTIN** (or Unique Identity Number), if the recipient is registered.
5. For an **unregistered recipient**, where the taxable value is **₹50,000 or more**: name and address of the recipient, the delivery address, and the name of the State and its code.
6. **HSN code** for goods or **SAC (accounting code)** for services, with the number of digits notified for your turnover.
7. **Description** of goods or services.
8. **Quantity** for goods, with unit or Unique Quantity Code.
9. **Total value** of supply.
10. **Taxable value**, taking into account any discount or abatement.
11. **Rate of tax**: central tax, State/UT tax, integrated tax, cess.
12. **Amount of tax** charged under each head.
13. **Place of supply**, with the name of the State, for supplies in the course of inter-State trade or commerce.
14. **Address of delivery**, where different from the place of supply.
15. **Whether tax is payable on reverse charge.**
16. **Signature or digital signature** of the supplier or authorised representative.

For taxpayers required to issue **e-invoices**, the invoice also carries the **QR code** with the embedded Invoice Reference Number (IRN) issued by the Invoice Registration Portal. Some large businesses must also print a **dynamic QR code** on B2C invoices; check whether a notification applies to you.

Two practical points:

- A **proviso** to Rule 46 says the signature or digital signature is not required for an electronic invoice issued in accordance with the IT Act. See [digital signature on invoices](/articles/digital-signature-on-invoices).
- The words **"Tax Invoice"** are conventionally printed at the top and are expected in practice. Use them.

## HSN digits by turnover

The number of HSN/SAC digits you must print depends on your aggregate turnover in the previous financial year, as notified by the government. Under the notification in force since April 2021:

| Aggregate turnover (previous FY) | HSN/SAC digits |
|---|---|
| Up to ₹5 crore | 4 digits (mandatory on B2B invoices; optional on B2C) |
| Above ₹5 crore | 6 digits |

Confirm the current notification, as these thresholds can change. More in [what is an HSN/SAC code](/articles/what-is-hsn-sac-code).

## A sample GST invoice format

Here is how Shree Balaji Traders in Jaipur lays out a B2B invoice to a buyer in Gujarat (inter-State, so IGST):

| Section | What it shows |
|---|---|
| Header | "Tax Invoice"; Shree Balaji Traders, address, GSTIN 08XXXXXXXXXX1Z5 |
| Invoice details | No. SBT/26-27/0412; Date 03-12-2026; Place of supply: Gujarat (24); Reverse charge: No |
| Buyer | Name, address, GSTIN 24XXXXXXXXXX1Z2 |
| Ship to | Warehouse address in Ahmedabad (different from billing) |
| Items | Description, HSN, quantity and unit, rate, discount, taxable value |
| Tax | IGST 18% and amount per line |
| Totals | Taxable value, IGST total, round-off, invoice total, amount in words |
| HSN summary | Taxable value and tax per HSN code |
| Footer | Bank details, terms, "For Shree Balaji Traders — Authorised Signatory" |

Had the buyer been in Rajasthan, the tax section would show CGST 9% + SGST 9% instead. Step-by-step help: [how to make a GST invoice](/articles/how-to-make-a-gst-invoice).

## How many copies

Under Rule 48, for **goods** the invoice is prepared in **triplicate**: original for the recipient, duplicate for the transporter, triplicate for the supplier. For **services**, **duplicate**: original for the recipient and duplicate for the supplier. Mark each copy accordingly. Where e-invoicing applies, the e-invoice framework changes how copies work in practice; follow current guidance.

## Time limits for issuing

- **Goods:** before or at the time of removal for supply (or delivery, where no movement is involved), under Section 31.
- **Services:** generally within 30 days of supply under Rule 47, with a longer period for certain financial-sector suppliers.
- **Continuous supplies** have their own timing rules.

## Other documents that are not tax invoices

Not every sale document is a tax invoice:

- **Bill of supply:** issued by composition taxpayers and for exempt supplies. See [bill of supply explained](/articles/bill-of-supply-explained).
- **Delivery challan:** for moving goods without a sale, such as job work or approval. See what is a delivery challan.
- **Receipt voucher:** for advances received.
- **Credit and debit notes:** for changes after invoicing.

## Small-value supplies to unregistered buyers

Rule 46 allows a registered person, subject to conditions, not to issue a tax invoice for each supply below ₹200 to an unregistered buyer who does not ask for one, provided a consolidated tax invoice is issued for such supplies at the close of each day. Check the conditions before relying on this.

## E-invoicing

If your aggregate turnover exceeds the notified threshold, B2B invoices (and certain other documents) must be reported to the Invoice Registration Portal, which returns an IRN and a signed QR code. Invoices that should have been e-invoiced but were not are not treated as valid tax invoices. Check the current threshold and reporting deadlines on the [e-invoice portal](https://einvoice1.gst.gov.in/) and read [e-invoicing and e-way bill basics](/articles/e-invoicing-and-e-way-bill-basics).

## Common format errors

- Invoice numbers longer than 16 characters, or using characters other than letters, numbers, hyphen and slash.
- Numbering that does not restart or continue correctly at the new financial year.
- Missing place of supply on inter-State invoices.
- No reverse charge indication.
- HSN with too few digits for your turnover.
- No State name and code for large B2C sales.

## Producing compliant GST invoices

Any tool is fine as long as the output contains the fields above. [DocGen](/) checks the GSTIN format and fills in the State, picks CGST + SGST or IGST from the place of supply, prints HSN codes with an HSN summary and amount in words, supports A4 and A5, and numbers each series automatically. It works offline on Windows, macOS and Linux. It does not generate e-invoice IRNs, so businesses in the e-invoicing mandate need a separate IRP route. See also [common invoice mistakes](/articles/common-invoice-mistakes).

## Frequently asked questions

### Is there a prescribed GST invoice format?

No fixed design. Rule 46 prescribes the contents; you can use any layout or software that includes all applicable fields.

### What is the maximum length of a GST invoice number?

Sixteen characters, using letters, numbers, hyphen and slash, unique for each financial year.

### Do I need the buyer's address on a B2C invoice?

For unregistered buyers, the name, address, delivery address and State are required when the taxable value is ₹50,000 or more. Below that, they are optional, though many businesses still include them.

### Is a signature mandatory on a GST invoice?

A signature or digital signature is listed in Rule 46, but a proviso exempts electronic invoices issued under the IT Act. Paper invoices should be signed.

### How many HSN digits should my invoice show?

Four digits if your previous year's aggregate turnover was up to ₹5 crore (mandatory for B2B), and six digits above that, under the current notification.
