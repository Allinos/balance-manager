---
title: E-Invoicing and E-Way Bill Basics (India, 2026)
description: E-invoicing and e-way bill basics for India as of December 2026: who must comply, IRN and QR code, the 30-day rule, e-way bill limits, validity and common errors.
date: 2026-10-21
updated: 2026-12-10
category: GST & Tax
tags: e-invoicing, e-way bill, irn, gst, compliance india
readingTime: 8
---
E-invoicing and e-way bills are two separate GST systems that small businesses often lump together because they appear on the same screen in billing software. One reports your **invoice** to the government; the other reports the **movement of goods**. Many growing businesses need both, some need only the e-way bill, and plenty of small shops need neither.

This guide covers e-invoicing and e-way bill basics as of December 2026. GST rules change through notifications and portal advisories, so for any figure that affects a large transaction, check the official [e-invoice portal](https://einvoice1.gst.gov.in) and [e-way bill portal](https://ewaybillgst.gov.in) before relying on it.

## Part 1: E-invoicing

### What it is

Under e-invoicing, you still create the invoice in your own software. The difference is that, before issuing it, you upload the invoice data in a standard format to an **Invoice Registration Portal (IRP)**. The IRP validates it and returns:

- an **IRN** (Invoice Reference Number), a unique 64-character hash, and
- a **signed QR code** containing key invoice details.

You print the QR code on the invoice. The data flows automatically into your GSTR-1 and, if you provide transport details, can generate the e-way bill at the same time.

An invoice that should have been e-invoiced but was not reported to the IRP is not treated as a valid tax invoice, which puts your customer's input tax credit at risk.

### Who has to do it (as of December 2026)

E-invoicing applies to registered businesses whose **aggregate turnover exceeded ₹5 crore in any financial year from 2017-18 onwards**. That threshold has applied since 1 August 2023. Once you cross it in any year, it applies from then on, even if turnover later drops.

It covers:

- B2B tax invoices,
- credit and debit notes issued to registered buyers,
- exports, and supplies to SEZs.

It does **not** cover ordinary B2C invoices to consumers (very large businesses have a separate dynamic QR code requirement for B2C).

**Exempt categories** include, among others, SEZ units, insurance companies, banks and financial institutions including NBFCs, goods transport agencies, passenger transport services, multiplex admission to cinema screens, and government departments and local authorities. Check the current list on the portal if you are in a borderline category.

**Change from 1 January 2027.** Notification 04/2026–Central Tax, dated October 2026, is reported to extend e-invoicing to self-invoices that recipients issue under reverse charge (for purchases from unregistered suppliers) and for import of services, from 1 January 2027. The ₹5 crore threshold itself is unchanged. If you pay tax under reverse charge and are above the threshold, read the notification on the [CBIC GST site](https://cbic-gst.gov.in) or ask your CA now.

### The 30-day reporting limit

Businesses with aggregate annual turnover of **₹10 crore or more** cannot report an invoice to the IRP more than 30 days after the invoice date (this has applied since 1 April 2025). Between ₹5 crore and ₹10 crore the 30-day block does not currently apply, but invoices should still be reported when issued. In practice, the safest habit is to generate the IRN at the moment you create the invoice.

### Cancelling an e-invoice

An IRN can be cancelled on the IRP within 24 hours of generation. After that, you cannot cancel on the portal; you correct the sale through a credit note (itself e-invoiced). Our guide to [credit and debit notes](/articles/credit-note-vs-debit-note) covers when to use which.

### Login security

Two-factor authentication is mandatory for logging in to the e-invoice and e-way bill portals for all taxpayers, regardless of turnover, since April 2025. If you use a GST Suvidha Provider or an API integration through your software, the same credentials and authentication rules apply.

## Part 2: E-way bills

### What it is

An e-way bill is an electronic document generated on the e-way bill portal for the **movement of goods**. It has two parts:

- **Part A**: invoice or challan details, GSTINs, place of delivery, HSN, value, reason for transport.
- **Part B**: transport details, mainly the vehicle number (or transporter ID and document number for rail, air or ship).

Services do not need e-way bills; this is purely about goods on the move.

### When it is needed

Under Rule 138 of the CGST Rules, an e-way bill is generally required when goods are moved and the **consignment value exceeds ₹50,000**, whether the movement is:

- for a sale,
- for reasons other than a sale (job work, branch transfer, sending for repair), or
- an inward supply from an unregistered person.

Some important points:

- **States can set their own thresholds for movement within the state.** Several states have used higher limits for intra-state movement. Check your state's current notification rather than assuming ₹50,000.
- **Job work across states**: an e-way bill is required regardless of value.
- **Certain goods are exempt** (listed in the rules), and some modes, like goods moved by non-motorised conveyance, have specific exemptions.
- **Consignment value** includes the taxable value plus GST, but excludes exempt supplies.

If you send goods on a [delivery challan](/articles/what-is-a-delivery-challan) rather than an invoice, you generate the e-way bill against the challan.

### Validity

For normal cargo, an e-way bill is valid for **one day for up to 200 km**, plus one more day for every further 200 km or part of it. A day ends at midnight, so an e-way bill generated at 11 pm on a 150 km trip is valid until midnight of the next day. Over-dimensional cargo has a shorter distance per day.

If goods cannot reach in time, you can extend validity within the window around expiry allowed by the portal (currently eight hours before or after). An unused e-way bill can be cancelled within 24 hours of generation, provided it has not been verified in transit.

### Who generates it

- The **supplier** (consignor) usually generates it.
- The **recipient** can, if they arrange transport.
- The **transporter** must, if neither party has and the value crosses the threshold.

### E-invoice and e-way bill together

If you are under e-invoicing, you can include transport details in the invoice upload, and the IRP creates the e-way bill along with the IRN. If you add Part B later, you can do so on the e-way bill portal using the IRN. This saves keying the same data twice.

## Who needs what: a quick table

| Your situation | E-invoice? | E-way bill? |
|---|---|---|
| Retail shop, turnover ₹80 lakh, local customers collect goods | No | No |
| Wholesaler, turnover ₹3 crore, ships ₹75,000 orders to other states | No | Yes |
| Manufacturer, turnover ₹12 crore, B2B sales | Yes (with 30-day rule) | Yes, for consignments over threshold |
| IT consultancy, turnover ₹7 crore, B2B services only | Yes | No (services) |
| Trader, turnover ₹4 crore, sends goods to job worker in another state | No | Yes, regardless of value |

Turnover figures are illustrative; apply the actual tests to your own numbers.

## Common errors and how to avoid them

- **GSTIN typos.** The IRP rejects invalid GSTINs. Validate the customer's GSTIN when you add them, not at billing time.
- **Wrong HSN code.** See [what is an HSN/SAC code](/articles/what-is-hsn-sac-code).
- **Duplicate invoice number.** The IRP rejects a document number already used in the same financial year for your GSTIN. See [invoice numbering best practices](/articles/invoice-numbering-best-practices).
- **Vehicle changed mid-route without updating Part B.** Update it on the portal before the goods move on in the new vehicle.
- **Expired e-way bill.** Plan for delays on long routes; extend in time.

## Where your billing software fits

Your billing software creates the invoice; the government portals register it. Some software connects directly to the IRP and e-way bill portal through a GST Suvidha Provider, which needs internet access and usually a paid API plan. Others, especially offline tools, let you create the GST invoice and print the e-way bill number and IRN once you generate them on the portal. DocGen's desktop app works fully offline and has fields for the e-way bill number and other dispatch details on invoices; it does not file on the portals for you ([learn more](/free-download)). If you are choosing software, our [best GST billing software in India](/articles/best-gst-billing-software-india) comparison is a good starting point.

## Frequently asked questions

### Is e-invoicing mandatory for small businesses?

Only if aggregate turnover exceeded ₹5 crore in any financial year since 2017-18 (as of December 2026). Below that, e-invoicing is not mandatory, though the e-way bill rules still apply when you move goods.

### Is an e-way bill required for services?

No. E-way bills apply only to the movement of goods.

### What is the penalty for moving goods without an e-way bill?

Goods and vehicles can be detained, and penalties apply under the GST law, which can be substantial relative to the tax involved. Check the current provisions with your CA, and generate the e-way bill before the goods leave.

### Can I generate an e-way bill after the goods have left?

No. The e-way bill must be generated before the movement starts. Part B can be updated if the vehicle changes during the journey.

### Where can I check the latest rules?

The official e-invoice portal, the e-way bill portal and the GST portal publish advisories and FAQs. CBIC publishes the notifications themselves.
