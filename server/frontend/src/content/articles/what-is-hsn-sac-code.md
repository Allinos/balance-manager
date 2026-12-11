---
title: What Is an HSN Code and SAC Code Under GST?
description: What is an HSN code and SAC code under GST? How the codes are structured, how many digits your invoice needs, how to find the right code, and mistakes to avoid.
date: 2026-10-14
updated: 2026-12-07
category: GST & Tax
tags: hsn code, sac code, gst, gstr-1, tax invoice
readingTime: 6
---
If you sell goods or services under GST in India, your invoices need a small number next to each item: an HSN code for goods or a SAC code for services. Most shop owners first meet these codes when a customer's accountant rejects an invoice for missing them. This guide explains what an HSN code and SAC code are, how many digits you need, and how to find the right one without spending an afternoon on it.

## What is an HSN code?

HSN stands for **Harmonized System of Nomenclature**. It is an international product classification maintained by the World Customs Organization and used by customs authorities in most countries. The first six digits are the same worldwide; countries add further digits for their own detail. India uses an eight-digit version for customs, and GST uses the same codes.

The structure works like a tree:

| Level | Digits | Example | Meaning |
|---|---|---|---|
| Chapter | 2 | 85 | Electrical machinery and equipment |
| Heading | 4 | 8509 | Electro-mechanical domestic appliances |
| Sub-heading | 6 | 8509 40 | Food grinders, mixers and juice extractors |
| Tariff item (India) | 8 | 8509 40 10 | A further split for Indian customs |

Each extra pair of digits narrows the description. For a GST invoice you usually need four or six digits, not all eight.

## What is a SAC code?

SAC stands for **Services Accounting Code**. It is India's classification for services under GST. All SAC codes start with **99**, and the commonly used codes are six digits.

| SAC heading | Covers (examples) |
|---|---|
| 9954 | Construction services |
| 9963 | Accommodation, food and beverage services |
| 9983 | Other professional, technical and business services |
| 9987 | Maintenance, repair and installation services (except construction) |

A carpenter fitting kitchen cabinets, a chartered accountant, and a restaurant each fall under different SAC headings, and the GST rate can depend on which one applies.

## How many digits do you need on an invoice?

This depends on your aggregate turnover in the previous financial year. Under Notification 78/2020–Central Tax, effective 1 April 2021:

| Previous year turnover | Digits required | Applies to |
|---|---|---|
| Up to ₹5 crore | 4 | B2B invoices (optional on B2C) |
| More than ₹5 crore | 6 | All tax invoices |

The government's [press release on the HSN requirement](https://pib.gov.in/PressReleasePage.aspx?PRID=1708713) confirms these limits. The same digit rule applies to the HSN summary you report in GSTR-1. If you generate e-invoices, the e-invoice system applies its own validations on HSN codes, so check the latest advisory on the e-invoice portal if an IRN is rejected.

You may always use **more** digits than required. Many businesses use six or eight digits even when four would do, because it pins down the GST rate more precisely.

## Why the code matters beyond compliance

The HSN or SAC code does more than satisfy a form field:

- **It decides the GST rate.** Rates are notified by HSN/SAC. Two similar-looking products can fall under different codes with different rates. Since the rate changes of 22 September 2025, many codes moved to 5% or 18%, so a code-by-code check of your item list is worth doing.
- **It shows up in your GSTR-1 HSN summary.** Mismatches between invoice codes and the summary create notices.
- **It helps your customer.** Their input tax credit and their own returns depend on your invoice being correct.
- **For exports and imports**, the first six digits link to customs classification.

## How to find the right HSN or SAC code

1. **Start from your supplier's invoice.** If you resell goods, your supplier's tax invoice usually shows the HSN code. That is a good first reference, though not a guarantee.
2. **Use the official search.** The [GST portal](https://www.gst.gov.in) has an HSN/SAC search where you can type a product or service name and see matching codes.
3. **Check the rate schedule.** Confirm the GST rate against the notified schedules on the CBIC site.
4. **Read the description carefully.** "Of plastics", "of wood", "electrically operated", "for domestic use" — these words decide the code.
5. **When in doubt, ask your CA.** Classification disputes are among the costlier GST problems, and a one-time check of your main products is cheap insurance.

### A worked example

Kaveri Traders sells three products:

| Product | HSN | Notes |
|---|---|---|
| Mixer grinder, 750W | 8509 40 | Domestic food grinders and mixers |
| Pressure cooker | 7615 or 7323 | Depends on material: aluminium (7615) vs iron/steel (7323). Check the actual product. |
| Wooden dining chair | 9401 | Seats; further digits depend on frame material |

Notice the pressure cooker. The same product category has two possible codes depending on what it is made of, and rates have historically differed. This is the kind of detail that the supplier's invoice may or may not get right.

## Common mistakes

- **Using one code for everything.** A hardware shop that puts 7318 (screws, bolts) on every item, including paint and tools.
- **Copying an outdated rate.** The code is right, but the rate attached to it in your billing software is from before a rate change.
- **Putting a SAC code on goods or vice versa.** Installation charges billed with a product are part of a composite or mixed supply; work out the correct treatment, don't just add a 99 code.
- **Too few digits.** A business crossing ₹5 crore turnover needs six digits from the next financial year.

## Setting it up once

Enter the HSN/SAC code and GST rate in your product list once, so every invoice picks them up. Billing software that stores codes per item and prints them automatically removes most of these errors. DocGen's desktop app, for example, keeps HSN/SAC and GST rate on each product and shows a short help note beside the field ([free trial](/free-download)).

For the full list of fields a GST invoice needs, see [how to make a GST invoice](/articles/how-to-make-a-gst-invoice). If you are a composition dealer or sell exempt goods, read [bill of supply explained](/articles/bill-of-supply-explained), since HSN codes still apply there. And for invoice layout, see [GST invoice format rules](/articles/gst-invoice-format-rules).

## Frequently asked questions

### Is HSN code mandatory for B2C invoices?

For businesses with turnover up to ₹5 crore, the 4-digit HSN code is mandatory on B2B invoices and optional on B2C. Above ₹5 crore, the 6-digit code is required on all tax invoices.

### What is the difference between HSN and SAC?

HSN codes classify goods and are based on an international system. SAC codes classify services and are specific to India's GST, all beginning with 99.

### Do composition dealers need HSN codes?

Composition dealers issue bills of supply, which also carry HSN codes as required by the rules, and they report summary information in their returns.

### What happens if I use the wrong HSN code?

If the wrong code led to the wrong tax rate, you may owe the difference with interest, and penalties can apply. If the rate was correct, the error is usually corrected through amendments. Fix the product master so it does not repeat.
