---
title: Digital Signature on Invoices: Is It Required?
description: Do invoices need a digital signature? GST rules in India, UK and UAE VAT, US e-sign law, and the difference between a DSC, an e-sign and a scanned image.
date: 2026-08-20
updated: 2026-11-06
category: Invoicing
tags: digital signature, invoice signature, DSC, electronic signature, GST
readingTime: 8
---
"Does my invoice need a signature?" comes up in almost every software demo I do. The honest answer is: it depends on the country, and on whether the invoice is paper or electronic. The question of a digital signature on invoices also gets muddled because three different things are called "digital signature" in everyday speech.

Let's untangle them first, then look at the rules.

## Three kinds of "signature"

| Type | What it is | Typical use |
|---|---|---|
| **Scanned or image signature** | A picture of your handwritten signature placed on the document | Everyday invoices, letters, quotations |
| **Electronic signature (e-sign)** | Any electronic method showing you approved a document, from typing your name to an OTP-based e-sign service | Contracts, approvals, online acceptance |
| **Digital signature (DSC)** | A cryptographic signature using a certificate issued by a licensed certifying authority; tampering breaks it | Tax filings, tenders, legally sensitive PDFs |

In India, the Information Technology Act, 2000 recognises both **digital signatures** and certain **electronic signatures** (such as Aadhaar-based eSign). Certifying authorities are licensed by the [Controller of Certifying Authorities](https://cca.gov.in/).

A scanned signature image is convenient, but it is not cryptographic. Anyone can copy it. It proves very little on its own.

## Digital signature on GST invoices in India

CGST Rule 46 lists the particulars of a tax invoice, and one of them is the **signature or digital signature** of the supplier or an authorised representative. So a printed GST invoice should be signed, either by hand or digitally.

There is an important relief. A proviso to Rule 46 (added in 2018) says the signature or digital signature is **not required** when an electronic invoice is issued in accordance with the Information Technology Act. Many businesses rely on this for invoices emailed as PDFs from their billing system. Because interpretations vary, confirm your approach with your CA and check the current text on the [CBIC website](https://cbic-gst.gov.in/).

For businesses under **GST e-invoicing**, the invoice is registered on the Invoice Registration Portal, which returns an IRN and a signed QR code. That registration, not your own signature, is what validates the e-invoice. See [e-invoicing and e-way bill basics](/articles/e-invoicing-and-e-way-bill-basics).

What I recommend to Indian clients:

- **Printed invoices:** sign by hand, or print an authorised signatory block with a signature image and get the copy signed where a customer insists.
- **PDF invoices by email or WhatsApp:** an image signature with "Authorised Signatory" and your company name is common practice. If your customers or auditors want more, use a DSC to sign the PDF.
- **Government and large corporate buyers:** some ask for digitally signed invoices in their vendor portals. Follow their instructions.

## United Kingdom

HMRC's list of what a VAT invoice must show does not include a signature. A clear, complete invoice is what matters. See [UK VAT invoice requirements](/articles/vat-invoice-requirements-uk).

## United Arab Emirates

The fields required on a UAE tax invoice under Article 59 of the VAT Executive Regulation do not include a signature. A stamp and signature are still common for trade custom, and some customers ask for them. For e-invoicing, the system's own validation applies. See [UAE VAT invoice requirements](/articles/vat-invoice-requirements-uae).

## United States

There is no general federal requirement to sign invoices. Where signatures matter, such as contracts and some approvals, the federal ESIGN Act and state laws based on the Uniform Electronic Transactions Act generally give electronic signatures legal effect. For sales tax invoices, see [sales tax invoice in the USA](/articles/sales-tax-invoice-usa).

## When a signature really helps

Even where the law does not demand one, a signature adds weight in some situations:

- **Delivery challans and proof of delivery:** the receiver's signature confirms goods arrived.
- **Quotations accepted by the customer:** a signature or written acceptance turns an offer into an agreement.
- **Credit notes and settlement letters:** both sides signing avoids later disputes.
- **High-value invoices to new customers:** a signed, stamped copy is harder to dispute.

The signature that matters most in commerce is often the *customer's*, not yours.

## How to add a signature in practice

### Image signature

1. Sign on white paper with a dark pen.
2. Scan or photograph it, crop tightly, and remove the background (save as PNG).
3. Upload it to your billing software once; it prints on every document above "Authorised Signatory".

Keep the image file private. It is easy to misuse.

### Digital signature certificate (DSC)

1. Buy a DSC from a licensed certifying authority (you need identity verification; usually a USB token).
2. Install the token driver and signing utility.
3. Sign PDFs using a PDF reader or utility that supports certificate signing. The signature panel will show who signed and whether the file has changed since.

### Electronic signature services

Tools like PandaDoc or Aadhaar eSign providers suit documents where the *other* party must sign, like contracts or accepted quotations. They are less common for routine invoices.

## A note on software

Most billing software, including [DocGen](/), lets you add your signature image to invoices and other documents, printed above the authorised signatory line. DocGen does not apply cryptographic DSC signatures itself; if you need those, sign the exported PDF with your DSC utility. For a wider comparison of tools, see [top 10 document generation tools](/articles/top-10-document-generation-tools).

## Frequently asked questions

### Is a signature mandatory on a GST invoice?

Rule 46 requires a signature or digital signature on a tax invoice, but a proviso exempts electronic invoices issued in line with the IT Act. Check with your CA how this applies to your invoices.

### Is a scanned signature the same as a digital signature?

No. A scanned signature is just an image. A digital signature uses a certificate and cryptography, and shows if the document was altered.

### Do UK or UAE VAT invoices need a signature?

Neither HMRC's VAT invoice list nor the UAE's Article 59 list includes a signature.

### Can I use one signature image for all employees?

Better not. Each authorised signatory should use their own, and access to signature images should be limited.
