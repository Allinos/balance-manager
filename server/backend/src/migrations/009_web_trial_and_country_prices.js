/**
 * Web app trial and prices per country.
 *
 *  - clients.web_trial_started_at / web_free_docs_used: the free trial of the DocGen web app (the browser app at /app/,
 *    not the Android app). It belongs to the customer account, so clearing the browser does not restart it:
 *    15 days, then 3 more documents in total (the count only grows).
 *  - country_prices: what a price (plan_prices row) costs in another country, in that country's currency. India and
 *    any country without a row pay the plan's own INR price. Managed in Admin → Products & pricing.
 *  - payments.inr_paise: the INR value of what was bought (the plan price in rupees), so revenue totals, reports and
 *    partner commissions stay in rupees when a customer pays in another currency.
 */

import { seedCountryPrices } from '../services/pricing.js';

export async function up(knex) {
  const mysql = knex.client.config.client === 'mysql2';
  const ts = (t, name) => (mysql ? t.string(name, 30) : t.timestamp(name, { useTz: true }));

  await knex.schema.alterTable('clients', (t) => {
    ts(t, 'web_trial_started_at').nullable();
    t.integer('web_free_docs_used').notNullable().defaultTo(0);
  });
  await knex.schema.createTable('country_prices', (t) => {
    t.increments('id').primary();
    t.integer('price_id').unsigned().notNullable().references('plan_prices.id').onDelete('CASCADE');
    t.string('country', 2).notNullable(); // ISO 3166-1 alpha-2, e.g. US
    t.string('currency', 3).notNullable(); // ISO 4217, e.g. USD
    t.integer('amount_minor').notNullable(); // cents, pence …
    t.boolean('is_active').notNullable().defaultTo(true);
    ts(t, 'created_at').notNullable();
    ts(t, 'updated_at').notNullable();
    t.unique(['price_id', 'country']);
    t.index(['country']);
  });
  await knex.schema.alterTable('payments', (t) => {
    t.integer('inr_paise');
  });
  await knex('payments').whereNull('inr_paise').update({ inr_paise: knex.ref('amount_paise') });

  await seedCountryPrices(knex);
}

export async function down(knex) {
  await knex.schema.alterTable('payments', (t) => t.dropColumn('inr_paise'));
  await knex.schema.dropTableIfExists('country_prices');
  await knex.schema.alterTable('clients', (t) => {
    t.dropColumn('web_free_docs_used');
    t.dropColumn('web_trial_started_at');
  });
}
