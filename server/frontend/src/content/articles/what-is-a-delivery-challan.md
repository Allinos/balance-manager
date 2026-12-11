---
title: What Is a Delivery Challan? Uses, Format and Rules
description: What is a delivery challan? When goods can move on a delivery challan under GST Rule 55, what it must contain, how many copies, and how it differs from an invoice.
date: 2026-07-29
updated: 2026-11-25
category: Guides
tags: delivery challan, rule 55, job work, gst, goods transport
readingTime: 6
---
A delivery challan is a document that goes with goods when they are moved but no sale is being billed at that moment. It lists what is being sent, how much, from whom, to whom and why. Think of it as the goods' travel paper when an invoice is not the right document yet, or not the right document at all.

If you have ever sent material to a job worker for polishing, sent samples to a customer "on approval", or moved stock between your own godowns, you have needed a delivery challan whether or not you called it that.

## What is a delivery challan used for?

Under GST in India, Rule 55 of the CGST Rules allows goods to be transported on a delivery challan instead of a tax invoice in these situations:

1. **Supply of liquid gas** where the exact quantity is not known at the time of removal.
2. **Goods sent for job work**, for example fabric sent to a dyer, or castings sent for machining.
3. **Movement for reasons other than supply**, such as sending goods for repair, exhibitions, sending returnable crates, or moving stock to another place of the same registration.
4. **Other supplies the government notifies.**

Two more everyday uses follow from GST law:

- **Sale on approval.** A jeweller sends pieces to a client to choose from. The goods move on a challan and the invoice is raised when the client keeps them (and in any case within six months of removal).
- **Goods sent in lots or in knocked-down condition.** A machine shipped in several parts: the full invoice is issued before the first lot, each lot travels with a challan referring to that invoice, and the original invoice goes with the last lot.

Outside India the term is less common. UK, UAE and US businesses usually call the equivalent document a **delivery note** or **packing slip**, and it is a commercial document rather than a tax requirement.

## What a delivery challan must contain

Rule 55 lists the particulars. Put plainly, a GST delivery challan should show:

- Challan number (up to 16 characters, unique for the financial year) and date.
- Name, address and GSTIN of the consigner (sender), if registered.
- Name, address and GSTIN or UIN of the consignee (receiver), if registered.
- HSN code and description of goods.
- Quantity (provisional, if the exact quantity is not known, as with liquid gas).
- Taxable value.
- Tax rate and amount (CGST, SGST/UTGST, IGST, cess) **only where the movement is for supply to the consignee**.
- Place of supply, for inter-state movement.
- Signature.

Many businesses also add the vehicle number, the transporter's name, the purpose ("Sent for job work – return expected by 15 Dec") and a "Received by" box for the consignee to sign. These are not in the rule but save a lot of follow-up.

### How many copies?

For supply of goods, the challan is prepared in triplicate:

| Copy | Marked | Who keeps it |
|---|---|---|
| Original | ORIGINAL FOR CONSIGNEE | Receiver |
| Duplicate | DUPLICATE FOR TRANSPORTER | Driver/transporter |
| Triplicate | TRIPLICATE FOR CONSIGNER | Your records |

Even where the rule is less specific, such as job work, most businesses print three copies for the same practical reasons.

## Delivery challan vs invoice vs e-way bill

People mix these up constantly, so here is the short version:

| | Delivery challan | Tax invoice | E-way bill |
|---|---|---|---|
| Purpose | Accompany goods without a sale being billed | Bill a sale and charge tax | Report goods movement to the GST system |
| Tax charged? | Only shown when movement is for supply | Yes | No (it is a report, not a bill) |
| Generated where? | Your books/software | Your books/software (plus IRP if e-invoicing applies) | E-way bill portal |
| Replaces the others? | No | No | No |

An e-way bill can be needed **in addition** to a delivery challan. If the value of goods moving is over the threshold (₹50,000 under the general rule), you generate an e-way bill using the challan as the document. For inter-state movement of goods to a job worker, an e-way bill is required regardless of value. Our [e-invoicing and e-way bill basics](/articles/e-invoicing-and-e-way-bill-basics) article has the details, and the rules themselves are published on the [CBIC GST site](https://cbic-gst.gov.in).

## A job work example

Sharma Brass Works in Jamnagar sends 400 kg of brass rods to a plating unit in Rajkot:

- **Challan DC-0215**, purpose "Sent for job work – nickel plating".
- HSN 7407, quantity 400 kg, taxable value ₹2,60,000 (value of the goods, for reference).
- No tax charged, because sending goods for job work is not a supply.
- Since the value is above ₹50,000, an e-way bill is generated against the challan.
- The plating unit returns the rods with its own challan and raises a tax invoice only for its **plating charges**.

Under GST, inputs sent for job work must come back (or be supplied from the job worker's premises) within one year, and capital goods within three years, or the original sending is treated as a supply. So keep an eye on open challans.

## Tracking open challans

The challan is the easy part. The hard part is remembering which ones are still open. A simple register with these columns does the job:

| Challan no. | Date | Party | Purpose | Qty sent | Qty returned | Status |
|---|---|---|---|---|---|---|
| DC-0215 | 02-Dec | Rajkot Platers | Job work | 400 kg | 0 | Open |
| DC-0216 | 03-Dec | Patel Jewellers | On approval | 12 pcs | 9 pcs | Partly closed (3 invoiced) |

Software makes this easier because statuses update when you convert a challan into an invoice. DocGen, for instance, has delivery challans as their own document type that can be converted into a tax invoice once goods are accepted ([free download](/free-download)). If you are still on spreadsheets, our [Excel vs billing software](/articles/excel-vs-billing-software) article explains when the switch pays off.

## Common mistakes

- Charging GST on a challan for job work or branch transfer within the same GSTIN.
- Forgetting the e-way bill because "it's only a challan".
- Not getting the consignee's signature, then having no proof of delivery when the customer disputes it.
- Using the same number series as tax invoices. Keep a separate `DC-` series. See [invoice numbering best practices](/articles/invoice-numbering-best-practices).

## Frequently asked questions

### Is a delivery challan the same as a delivery note?

Broadly yes. "Delivery challan" is the Indian term with specific GST rules; "delivery note" is used in the UK, UAE and elsewhere for a similar commercial document that lists goods delivered.

### Can I sell goods on a delivery challan?

No. A sale needs a tax invoice (or bill of supply). A challan can accompany goods before the invoice in specific cases like sale on approval, but the invoice must follow.

### Does a delivery challan need an e-way bill?

If the consignment value exceeds the e-way bill threshold, yes. For inter-state movement of goods sent for job work, the e-way bill is needed whatever the value.

### Is GST charged on a delivery challan?

Only when the movement is for supply to the consignee. For job work, repairs, exhibitions and similar movements, the challan shows value but no tax.
