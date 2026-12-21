// A market is configuration, not code. To add one: add an entry here, enable its merchants in
// merchants.js after a terms review, and add any catalogue units it needs. The engine itself does not change.
//   taxPolicy: 'exclude_tax'  -> offers flagged tax-inclusive are rejected (US shelf prices are pre-tax)
//              'include_tax'  -> offers must be explicitly tax-inclusive (e.g. UK/EU VAT-inclusive shelf prices)
export const MARKETS = {
  US: { id: 'US', currency: 'USD', postal: /^\d{5}$/, postalError: 'invalid_zip', taxPolicy: 'exclude_tax', enabled: true },
  GB: { id: 'GB', currency: 'GBP', postal: /^(?:GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[ABD-HJLNP-UW-Z]{2})$/i, postalError: 'invalid_postcode', taxPolicy: 'include_tax', enabled: true },
  // Planned, not enabled: CA, FR, DE, IT, ES, NL. Their entries need source and terms review first.
};
