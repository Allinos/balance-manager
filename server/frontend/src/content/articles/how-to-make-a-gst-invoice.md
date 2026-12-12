---
title: How to Make a GST Invoice (With a Worked Example)
description: How to make a GST invoice that meets Rule 46: mandatory fields, CGST/SGST vs IGST, HSN codes, invoice timing and a worked example for small Indian businesses.
date: 2026-07-08
updated: 2026-12-02
category: GST & Tax
tags: gst invoice, tax invoice, rule 46, cgst sgst igst, india
readingTime: 7
---
A GST invoice (formally a "tax invoice") is the document a GST-registered business issues when it sells taxable goods or services in India. Your customer's input tax credit depends on it, and your own GST return is built from it. So when you learn how to make a GST invoice, the goal is simple: every field the law asks for, in the right place, with the tax worked out correctly.

This guide is written for shop owners, traders and service providers who are registered under GST and issue a handful to a few hundred invoices a month.

## Who has to issue a GST tax invoice?

If you are a regular GST-registered taxpayer making a taxable supply, you issue a tax invoice. Two common exceptions:

- **Composition scheme dealers** cannot charge GST to customers, so they issue a [bill of supply](/articles/bill-of-supply-explained) instead.
- **Exempt or nil-rated supplies** (for example, fresh vegetables) also go on a bill of supply.

For small retail sales to unregistered customers below ₹200, the rules allow you to skip an individual invoice if the customer does not ask for one, and issue one consolidated invoice for the day. Most shops still print a bill for every sale, which is simpler to reconcile.

## Mandatory fields on a GST invoice (Rule 46)

Rule 46 of the CGST Rules lists what a tax invoice must contain. In plain terms:

1. Your name, address and GSTIN.
2. A consecutive invoice number, up to 16 characters, unique for the financial year. Letters, numbers, hyphen (-) and slash (/) are allowed.
3. Date of issue.
4. Customer's name, address and GSTIN (if the customer is registered).
5. For unregistered customers where the invoice value is ₹50,000 or more: name, address, and the delivery address with state name and code.
6. HSN code for goods or SAC code for services (see the digit rules below).
7. Description of goods or services.
8. Quantity and unit (for goods).
9. Total value and taxable value after any discount or abatement.
10. Rate and amount of tax: CGST, SGST/UTGST, IGST, and cess where it applies.
11. Place of supply with state name, for inter-state supplies.
12. Delivery address if different from the place of supply.
13. Whether tax is payable on reverse charge.
14. Signature or digital signature of the supplier or authorised representative.

If you want the layout side of this (where each field normally sits on the page), our companion piece on [GST invoice format rules](/articles/gst-invoice-format-rules) goes through a sample format section by section.

### How many HSN digits do you need?

Since 1 April 2021, under Notification 78/2020–Central Tax:

| Aggregate turnover in previous year | HSN digits on invoice |
|---|---|
| Up to ₹5 crore | 4 digits (mandatory for B2B; optional for B2C) |
| More than ₹5 crore | 6 digits (all invoices) |

Services use SAC codes, which follow the same digit logic. Our article on [HSN and SAC codes](/articles/what-is-hsn-sac-code) explains how to find the right one.

## CGST + SGST or IGST? Getting the place of supply right

This is where most new users go wrong. The rule of thumb:

- **Seller and place of supply in the same state** → charge CGST + SGST (half the rate each).
- **Seller and place of supply in different states** → charge IGST (the full rate).

For goods, the place of supply is usually where the goods are delivered. For most services it is the customer's location if they are registered, otherwise the supplier's location, though there are special rules for things like property-related services and events.

A quick example. Kaveri Traders in Bengaluru (Karnataka) sells kitchen appliances at 18% GST:

- To a customer in Mysuru (Karnataka): 9% CGST + 9% SGST.
- To a customer in Chennai (Tamil Nadu): 18% IGST.

Your GSTIN's first two digits are your state code (29 for Karnataka, 33 for Tamil Nadu), which is a handy check when entering a registered customer's details.

## A note on GST rates after September 2025

From 22 September 2025 the GST Council moved most goods and services to a simpler structure with two main rates, 5% and 18%, and a 40% rate for a small list of luxury and "sin" goods. The old 12% and 28% slabs were largely folded into these. If your item master still has rates from before that date, check each product against the notified rate schedule on the [CBIC GST portal](https://cbic-gst.gov.in) rather than assuming.

## Step by step: making the invoice

1. **Set up your business profile once**: legal name, trade name, address, GSTIN, state, bank details and logo.
2. **Pick the next invoice number** in your series. Do not skip or reuse numbers.
3. **Enter the customer** with their GSTIN and state. The state decides CGST/SGST vs IGST.
4. **Add items** with description, HSN/SAC, quantity, unit, rate, discount and GST rate.
5. **Add other charges** like freight or packing. These are generally part of the taxable value and taxed at the rate of the main supply.
6. **Check totals**: taxable value, each tax head, round-off, grand total, and the amount in words.
7. **Mark reverse charge** as Yes or No.
8. **Sign** physically or digitally, and add bank or UPI details for payment.
9. **Issue copies**: for goods, the original for the recipient, duplicate for the transporter and triplicate for your own records.

## Worked example

Kaveri Traders sells to a registered retailer in Chennai:

| Item | HSN | Qty | Rate (₹) | Taxable value (₹) | IGST 18% (₹) |
|---|---|---|---|---|---|
| Mixer grinder 750W | 8509 | 10 | 3,200 | 32,000 | 5,760 |
| Freight | — | — | — | 1,500 | 270 |
| **Total** | | | | **33,500** | **6,030** |

Grand total: ₹39,530. Place of supply: Tamil Nadu (33). Reverse charge: No.

The consignment value is ₹39,530, below the general ₹50,000 e-way bill threshold, so no e-way bill is needed for this one, though some states set their own limits for movement within the state. Our [e-invoicing and e-way bill basics](/articles/e-invoicing-and-e-way-bill-basics) article explains when each applies.

## When to issue the invoice

- **Goods**: at or before the time of removal or delivery.
- **Services**: generally within 30 days of supplying the service (45 days for banks and insurance companies).

Issuing late can push your tax liability into the wrong month and cause mismatches with your customer's GSTR-2B.

## Mistakes we see often

- Using the customer's billing state when goods were shipped to another state.
- Reusing a cancelled invoice number.
- Leaving out the HSN code on B2B invoices.
- Typing the GSTIN wrong. Always verify it on the [GST portal](https://www.gst.gov.in) search.

There is a longer list in [common invoice mistakes](/articles/common-invoice-mistakes).

## Doing it in software

A spreadsheet works until it doesn't. Billing software that validates the GSTIN, reads the state from it, and picks CGST/SGST or IGST automatically removes most of the errors above. DocGen does this in its desktop app and works fully offline, which suits shops with patchy internet; there is a [15-day free trial](/free-download). If you are still comparing options, see [best GST billing software in India](/articles/best-gst-billing-software-india).

## Frequently asked questions

### Can I make a GST invoice by hand?

Yes. A handwritten invoice is valid if it has all Rule 46 fields and a proper serial number. It is slower and error-prone, and if your business falls under e-invoicing, B2B invoices must be reported to the IRP electronically anyway.

### Is a signature mandatory on a GST invoice?

Rule 46 requires a signature or digital signature of the supplier or an authorised representative. E-invoices authenticated on the IRP do not need a separate signature.

### What if I make a mistake on an issued invoice?

Do not edit or delete it. Issue a credit note or debit note to correct the value or tax. That keeps your numbering and your returns consistent.

### Do I need a separate invoice series for each branch?

You may use multiple series, but each number must be unique within the financial year for that GSTIN. Many businesses use a prefix per branch, such as `BLR/26-27/0012`.
