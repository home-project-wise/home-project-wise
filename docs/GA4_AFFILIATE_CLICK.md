# GA4 `affiliate_click`

Sent by `website/analytics.js` when a visitor clicks or middle-clicks one of HPW's Awin links.
It is a click, not a sale (Awin transaction) and not earnings (confirmed Awin commission).

| Parameter | Example |
|---|---|
| affiliate_network | awin |
| advertiser_id (also kept as merchant_id) | 126513 |
| merchant_name (known advertisers only) | Argendon |
| product_name (single-product links only) | Argendon Shield 35M 70-pint crawl-space dehumidifier |
| link_url (query reduced to awinmid) | https://www.awin1.com/cread.php?awinmid=126513 |
| link_text | View Argendon Shield 35M 70-pint crawl-space dehumidifier → |
| page_location, page_path, page_title | article URL, path, title |

Also sent, unchanged: link_domain, merchant_domain, destination_url.
Not sent for Do Not Track or Global Privacy Control, non-production hosts, or URLs with sensitive parameters.
Short links (tidd.ly) are not detected; the site has none.

A new advertiser or product link needs one line in MERCHANTS or PRODUCTS.

## Manual GA4 setup
1. Admin > Data display > Custom definitions > Create custom dimension, scope Event, for:
   affiliate_network, advertiser_id, merchant_name, product_name, link_text.
   (link_url, page_location and page_title are built in.)
2. After a real click shows in Realtime or DebugView, mark `affiliate_click` as a key event.
3. Do not create a purchase or revenue event from it.
