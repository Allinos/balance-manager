---
title: How to Back Up Business Documents (Simple Plan)
description: How to back up business documents the simple way: the 3-2-1 rule, what to back up, external drives vs cloud, a weekly routine and quarterly restore tests.
date: 2026-11-12
updated: 2026-12-09
category: Guides
tags: backup, business documents, data safety, 3-2-1 rule, ransomware
readingTime: 8
---
The first time most small businesses think about backups is the day after a hard disk dies. I have sat with owners trying to rebuild a year of invoices from WhatsApp chats and emailed PDFs. It can be done, mostly, but it takes weeks. Knowing how to back up business documents properly takes an afternoon to set up and ten minutes a week after that.

This guide gives you a plan that a business without an IT person can follow.

## What can go wrong

- **Hardware failure.** Laptop drives fail without warning.
- **Theft or loss.** Laptops get stolen from cars and offices.
- **Ransomware.** Malicious software encrypts your files and demands payment. It also encrypts any backup drive that is plugged in at the time.
- **Accidental deletion or overwriting.** Someone saves over the master price list.
- **Fire, water, pests.** Offices in old buildings and basements face all three.
- **Account problems.** A cloud account gets locked or a subscription lapses.

A good backup plan protects against all of these, not just the first.

## The 3-2-1 rule

The simplest rule that works:

- **3** copies of your data (the original plus two backups)
- **2** different types of storage (for example, internal disk and external drive)
- **1** copy off-site (at home, in a cloud drive, or with a trusted person)

For a small business that might look like:

| Copy | Where | How often |
|---|---|---|
| Working copy | Office computer | Live |
| Backup 1 | External USB drive in the office, unplugged after each backup | Weekly (daily in busy periods) |
| Backup 2 | Cloud drive or a second USB drive kept at home | Weekly or monthly |

## What to back up

Make a list. It is usually more than people think:

1. **Billing and accounting data.** Your billing software's data file or its backup export. This is the most important item.
2. **Issued documents as PDFs** (invoices, quotations, credit notes), if your software stores them separately.
3. **Scanned incoming documents:** supplier bills, contracts, delivery proofs.
4. **Tax records:** returns filed, challans, acknowledgements.
5. **HR files:** appointment letters, salary records, signed letters.
6. **Price lists, designs, catalogues, logos** and the signature image you use on documents.
7. **Email**, if your mail is stored on the computer rather than online.
8. **License keys and passwords**, stored securely (a password manager, not a text file on the desktop).

## How to back up your billing software

Every billing tool stores data differently, so find out exactly how yours works:

- **Cloud tools:** your data is on the vendor's servers. Still export regularly (PDF and CSV), in case your account is closed or the vendor changes.
- **Desktop tools:** data usually lives in a local database file. Use the software's built-in backup function rather than copying files while the program is open, which can create a corrupt copy.

[DocGen](/), for example, keeps all business data in one local file and has a backup option that writes a copy to wherever you choose; external files you add to its Document Manager are stored inside the database, so they are included. The Android app keeps data on the phone, so back it up and keep the copy off the phone too.

## A weekly routine (10 minutes)

Every Friday or Saturday:

1. Close your billing software normally.
2. Plug in the backup drive.
3. Run the billing software's backup to the drive, naming the file with the date: `docgen-backup-2026-11-14`.
4. Copy the documents folder (scans, PDFs, HR files) to the drive.
5. Unplug the drive and put it away. **Do not leave it connected.**
6. Once a month, copy the latest backup to your off-site location.

Keep several weeks of backups, not just the latest. If a file was corrupted three weeks ago and you only keep last week's copy, you have backed up the problem.

## Test the restore

A backup you have never restored is a hope, not a backup. Once a quarter:

- Take the latest backup to another computer (or a spare user account).
- Restore it using your software's restore option.
- Open five random invoices and check they are complete.

Rahman Electricals in Chennai backed up faithfully for two years to a drive that turned out to have been failing silently. They found out only when they needed it. A quarterly test would have caught it in the first three months.

## Cloud backup: points to check

Cloud drives are an easy off-site copy. Before relying on one:

- Turn on **two-factor authentication** for the account.
- Understand **sync vs backup**: a synced folder deletes files in the cloud when you delete them locally. Look for version history or a separate backup feature.
- Know **where** the data is stored if your customers or regulators care.
- Encrypt sensitive files (salary data, ID copies) before uploading if the service does not do it for you.

## Protecting against ransomware

- Keep at least one backup **disconnected** from the computer and the network.
- Keep your operating system and software updated.
- Do not open unexpected attachments, especially "invoice" or "payment" files from unknown senders. Ironically, fake invoices are a common way ransomware arrives.
- Give staff normal user accounts, not administrator rights.

## How long to keep backups

Match your record-keeping obligations. GST in India, UK VAT (six years) and UAE VAT (generally at least five years) all require records for several years, so keep year-end backups for at least that long. A simple method: at the end of each financial year, make a backup labelled with the year, store it in two places, and keep it.

Read more on going digital safely in [how to go paperless in a small business](/articles/how-to-go-paperless-small-business), and on what records to keep in [UK VAT invoice requirements](/articles/vat-invoice-requirements-uk) and [UAE VAT invoice requirements](/articles/vat-invoice-requirements-uae).

## Common backup mistakes

- Backing up to a folder on the same disk.
- Leaving the backup drive permanently connected.
- Only keeping one backup version.
- Never testing a restore.
- Forgetting the phone, where many invoices and receipts now live.

## Frequently asked questions

### How often should a small business back up?

Weekly at minimum; daily if you issue many invoices a day. Back up before every software update and at every year-end.

### Is cloud storage enough as a backup?

It is a good off-site copy, but not on its own. A synced folder can replicate deletions and ransomware. Keep an offline copy too.

### What is the best backup device for a small office?

Two external USB drives used in rotation are simple, cheap and effective. Keep one off-site.

### Do I need to back up if my billing software is in the cloud?

Yes. Export your data regularly so you are not dependent on one account or vendor.
