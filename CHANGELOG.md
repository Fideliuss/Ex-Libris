# Changelog

Généré automatiquement par release-please jusqu'à la version 1.3.0 (outil
retiré ensuite). Les entrées suivantes sont ajoutées à la main à chaque
promotion `develop` -> `main`.

Historique technique (commits, PR, hashes) : pas ce qui est montré dans
l'app. Pour le pop-up "Quoi de neuf" vu par l'utilisateur, voir
`src/lib/whatsNew.js`, à tenir à jour en parallèle (voir CONTRIBUTING.md,
section « Livrer vers main »).

## 2.0.0 (2026-12-27)

Complete redesign of the interface. No change to the data or to the database schema.

### Features

* new color and type theme, new logo, and a top navigation bar shared by every page ([#181](https://github.com/Fideliuss/Ex-Libris/pull/181), [#182](https://github.com/Fideliuss/Ex-Libris/pull/182), [#183](https://github.com/Fideliuss/Ex-Libris/pull/183))
* the collection uses the full width, with the filters in a left drawer ([#184](https://github.com/Fideliuss/Ex-Libris/pull/184))
* covers keep their real format, books without a cover get a "collection blanche" cover, each status has its own sign and the selected book is outlined in its status color ([#185](https://github.com/Fideliuss/Ex-Libris/pull/185))
* a book opens in a right drawer above the current page, closed by a click on empty space ([#186](https://github.com/Fideliuss/Ex-Libris/pull/186), [#188](https://github.com/Fideliuss/Ex-Libris/pull/188))
* redesigned book sheet: the series on a shelf with a pull-out animation between volumes, and a reading journey ([#189](https://github.com/Fideliuss/Ex-Libris/pull/189))
* adding and editing a book happen in the same drawer, with a live preview and a confirmation before leaving unsaved changes ([#190](https://github.com/Fideliuss/Ex-Libris/pull/190))
* the statistics page is a reading dashboard: animated figures, click-to-filter by month, type or rating, flipping covers, a reading-days calendar, and the rankings in their own view; the period now defaults to the current year, and the latest-book-per-type block and the donut chart are gone ([#191](https://github.com/Fideliuss/Ex-Libris/pull/191))

### Bug Fixes

* the collection filters are kept when moving between pages ([#187](https://github.com/Fideliuss/Ex-Libris/pull/187))

### Internal

* database: the baseline is split into one migration per domain, with the same schema; nothing to apply to run this release ([#179](https://github.com/Fideliuss/Ex-Libris/pull/179))
* documentation aligned with the incremental migration workflow ([#180](https://github.com/Fideliuss/Ex-Libris/pull/180))

## 1.14.1 (2026-12-08)

### Bug Fixes

* "Retour à la collection" restores the filters, the sort and the section (Collection, Wishlist, À compléter) held in the URL: the session navigation counter never went above zero, so the back link always fell back to `/`; the fallback now replaces the current entry instead of stacking a new one, so a later "Retour" cannot step back onto a page from before an app suspend ([#175](https://github.com/Fideliuss/Ex-Libris/pull/175))
* authors and tags typed on a smartphone keyboard are validated: a comma or a line break in the typed text validates the name, leaving the field validates the draft, and the Enter key is shown as "done" ([#176](https://github.com/Fideliuss/Ex-Libris/pull/176))

### Internal

* `supabase/config.toml` fixed for Supabase CLI v3, backup section updated in `CONTRIBUTING.md`; no database change ([#174](https://github.com/Fideliuss/Ex-Libris/pull/174))
* documentation: `CONTEXT.md` with the current project state, module stack and backup policy in `CONTRIBUTING.md`, tag references renamed to `vX.Y.Z` and Netlify badge in the README ([#170](https://github.com/Fideliuss/Ex-Libris/pull/170), [#171](https://github.com/Fideliuss/Ex-Libris/pull/171), [#172](https://github.com/Fideliuss/Ex-Libris/pull/172), [#173](https://github.com/Fideliuss/Ex-Libris/pull/173))

## 1.14.0 (2026-10-18)

### Features

* off-series books: a new "Hors-série" checkbox under the volume field of the book form, with an optional number of its own; off-series books appear as "HS" chips after the volumes on the book sheet, as an "HS" badge on the cards, and sort after the volumes in the Tome sort; the volume field now only accepts whole numbers ([#167](https://github.com/Fideliuss/Ex-Libris/pull/167))
* the CSV export has a new `hors_serie` column ([#167](https://github.com/Fideliuss/Ex-Libris/pull/167))

### Bug Fixes

* the "Série sans lacune" achievement ignores off-series books, which could fill a gap in the numbering ([#167](https://github.com/Fideliuss/Ex-Libris/pull/167))
* the Libib import only reads whole numbers as a volume number: a decimal prefix such as "1.5 - " stays in the title ([#167](https://github.com/Fideliuss/Ex-Libris/pull/167))
* a book without a title no longer breaks the title sort, it goes under "#" ([#166](https://github.com/Fideliuss/Ex-Libris/pull/166))
* CSV export: text cells starting with `=`, `+`, `-` or `@` get a leading quote, so a spreadsheet no longer reads them as a formula ([#166](https://github.com/Fideliuss/Ex-Libris/pull/166))
* CSV export: an empty library still produces the header row, and the file is named with the local date instead of the UTC date ([#166](https://github.com/Fideliuss/Ex-Libris/pull/166))

### Performance

* the library is loaded one owner at a time: your own books at sign-in (one request instead of two parallel full downloads), another household member's books only the first time you switch to them, and no more full reload after 60 seconds of navigation ([#164](https://github.com/Fideliuss/Ex-Libris/pull/164))

### Internal

* database: `books.is_off_series` column and two constraints (whole volume numbers, an off-series book belongs to a series), applied to the production database on 2026-10-18 before this release ([#167](https://github.com/Fideliuss/Ex-Libris/pull/167))
* security headers on every response (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and a Content-Security-Policy in report-only mode, which reports in the console and blocks nothing; `source-map-js` updated to fix an `npm audit` alert ([#163](https://github.com/Fideliuss/Ex-Libris/pull/163))
* dependencies updated within their ranges (supabase-js, react 19.3, vite 8.3, vitest 4.1.12...), `xlsx` pinned to 0.20.3 ([#163](https://github.com/Fideliuss/Ex-Libris/pull/163))
* test coverage measurement (`npm run test:coverage`), `no-undef` lint rule, page logic moved to `src/lib`, unit tests from 109 to 339 and database checks from 40 to 115 ([#165](https://github.com/Fideliuss/Ex-Libris/pull/165), [#167](https://github.com/Fideliuss/Ex-Libris/pull/167))
* documentation: merge methods and the preparation PR step added to `CONTRIBUTING.md` ([#161](https://github.com/Fideliuss/Ex-Libris/pull/161), [#162](https://github.com/Fideliuss/Ex-Libris/pull/162))

## 1.13.0 (2026-10-16)

### Features

* the running version (and build) is now shown at the bottom of the Account page and prefilled in the bug report link ([#157](https://github.com/Fideliuss/Ex-Libris/pull/157))
* when a new version of the app has been downloaded, a dialog shows the current and the new version with a "Recharger" button, instead of updating silently; the app looks for updates every hour and when it comes back to the foreground ([#157](https://github.com/Fideliuss/Ex-Libris/pull/157))

### Bug Fixes

* a background reload of the library that answered after a book edit could put the old values back until the next reload ([#158](https://github.com/Fideliuss/Ex-Libris/pull/158))

## 1.12.2 (2026-10-16)

### Bug Fixes

* re-importing a Libib or My Library file no longer creates duplicates of books without an ISBN: they are now matched on title and first author ([#151](https://github.com/Fideliuss/Ex-Libris/pull/151))
* Escape now closes every dialog (purchase, rating, "Quoi de neuf"), not only the cover viewer and the achievement dialog ([#149](https://github.com/Fideliuss/Ex-Libris/pull/149))
* signing in with an unconfirmed account now asks the user to open the confirmation email, instead of showing instructions meant for the Supabase console ([#151](https://github.com/Fideliuss/Ex-Libris/pull/151))
* the ISBN search gives up after 8 seconds per source instead of freezing the "Chercher" button when a source does not answer ([#151](https://github.com/Fideliuss/Ex-Libris/pull/151))

### Performance

* books, household members and profile are loaded once per session and shared between pages, instead of reloading the whole library on every page ([#149](https://github.com/Fideliuss/Ex-Libris/pull/149))
* opening a book no longer downloads the whole library, and the add/edit form no longer sends 16 requests when it opens ([#149](https://github.com/Fideliuss/Ex-Libris/pull/149))
* Collection filters are computed in one pass, cards only redraw when they change, and covers load as they scroll into view ([#149](https://github.com/Fideliuss/Ex-Libris/pull/149))
* the first install download of the app is halved (1.5 MB to 0.8 MB): the Excel import and the barcode scanner are only fetched when used ([#149](https://github.com/Fideliuss/Ex-Libris/pull/149))
* database access rules are evaluated once per query instead of once per row (applied to the production database directly, see [#152](https://github.com/Fideliuss/Ex-Libris/pull/152) and [#153](https://github.com/Fideliuss/Ex-Libris/pull/153))

### Internal

* code audit: duplication down from 2.4% to 0.8%, lint warnings from 6 to 0, unit tests from 55 to 105 ([#149](https://github.com/Fideliuss/Ex-Libris/pull/149), [#151](https://github.com/Fideliuss/Ex-Libris/pull/151), [#154](https://github.com/Fideliuss/Ex-Libris/pull/154))
* README rewritten, workflow documentation moved to `CONTRIBUTING.md` ([#154](https://github.com/Fideliuss/Ex-Libris/pull/154))

## 1.12.1 (2026-10-02)

### Bug Fixes

* the household member selection (EXL A.6, v1.12.0) never actually persisted across pages in production: a per-route error boundary was wrapping the entire app and keyed on the URL, so it fully remounted every provider — including the one holding that selection — on every single navigation, not just after a crash ([#146](https://github.com/Fideliuss/Ex-Libris/pull/146))

## 1.12.0 (2026-10-01)

### Features

* Collection filters now narrow each other down — selecting a type or any other filter only offers matching values in the remaining filters, instead of listing every value in the whole library ([#142](https://github.com/Fideliuss/Ex-Libris/pull/142))
* filters are now available on the "À compléter" tab, not just Collection and Wishlist ([#141](https://github.com/Fideliuss/Ex-Libris/pull/141))
* a filtered search with no results in Collection or Wishlist now offers a shortcut to the matching results in the other tab, instead of looking like the book doesn't exist ([#143](https://github.com/Fideliuss/Ex-Libris/pull/143))

### Bug Fixes

* the book detail and edit form's "back" button could loop between the two pages after the app was resumed from being backgrounded/discarded by the OS, with no way out except closing it ([#139](https://github.com/Fideliuss/Ex-Libris/pull/139))
* viewing a household member's library then navigating to Stats, Succès, or back from a book detail page silently reset the view to your own library ([#140](https://github.com/Fideliuss/Ex-Libris/pull/140))

## 1.11.0 (2026-09-16)

### Features

* redesigned Format/Reliure/Édition spéciale controls with segmented pills for mutually-exclusive choices and chip-style selectors, and added Format/Reliure to the book completeness check ([#132](https://github.com/Fideliuss/Ex-Libris/pull/132))
* cover images are now automatically resized and compressed to WebP before upload, instead of storing multi-megabyte phone photos as-is ([#135](https://github.com/Fideliuss/Ex-Libris/pull/135))

### Bug Fixes

* replacing or removing a book's cover, or deleting a book, now removes the corresponding file from storage instead of leaving it behind ([#133](https://github.com/Fideliuss/Ex-Libris/pull/133))
* leaving the add/edit form without saving no longer uploads the chosen cover — the file is only sent to storage once the book is actually saved ([#135](https://github.com/Fideliuss/Ex-Libris/pull/135))

## 1.10.0 (2026-09-15)

### Features

* migrate achievement claims (succès) from localStorage to a real database table, visible across devices and household members instead of trapped in a single browser ([#123](https://github.com/Fideliuss/Ex-Libris/pull/123))
* unify the household switcher into a single dropdown across Collection, Stats and Succès, replacing the pill row that didn't scale well with many members ([#122](https://github.com/Fideliuss/Ex-Libris/pull/122), [#126](https://github.com/Fideliuss/Ex-Libris/pull/126))
* quick "wishlist" checkbox at the top of the book form, always visible, with a purchase price/date prompt offered when marking an existing wishlist book as owned ([#129](https://github.com/Fideliuss/Ex-Libris/pull/129))
* half-star ratings (0 to 5, 0.5 increments), with a redesigned star picker; the rating field now only shows once a book is marked "Lu" ([#129](https://github.com/Fideliuss/Ex-Libris/pull/129))
* book cover thumbnail is clickable (full-size view) and accepts click/drag-and-drop upload, on both the add/edit form and the book detail page ([#129](https://github.com/Fideliuss/Ex-Libris/pull/129))
* floating "save" button on the add/edit form (sticky under the preview on desktop, floating bottom-right on mobile), in addition to the one at the bottom of the form ([#129](https://github.com/Fideliuss/Ex-Libris/pull/129))

### Bug Fixes

* a household member invited through the newer friend-code flow could not see books shared by the rest of the household (RLS policy never updated for the new model) ([#121](https://github.com/Fideliuss/Ex-Libris/pull/121))
* the household switcher now always shows the current user's own entry first, instead of alphabetical order ([#122](https://github.com/Fideliuss/Ex-Libris/pull/122))
* the household switcher on Succès and the owner name on a shared book's page, both broken since the multi-person household rework, are restored ([#122](https://github.com/Fideliuss/Ex-Libris/pull/122))
* a household member's not-yet-claimed achievement could be accidentally claimed for the viewer instead of the actual owner ([#122](https://github.com/Fideliuss/Ex-Libris/pull/122), [#125](https://github.com/Fideliuss/Ex-Libris/pull/125))
* a not-yet-claimed minor achievement showed an inconsistent color when viewing a household member's succès ([#125](https://github.com/Fideliuss/Ex-Libris/pull/125))
* book listing queries (tags, authors, collections, publishers, series, universes) now paginate past 1000 entries like the main book list already did, instead of silently truncating a very large library ([#127](https://github.com/Fideliuss/Ex-Libris/pull/127))
* ISBN is now included in the "à compléter" completeness check, instead of the one field a scan never prompts you to fill in yourself ([#128](https://github.com/Fideliuss/Ex-Libris/pull/128))
* the reading calendar and chart tooltips were unreadable in dark mode ([#128](https://github.com/Fideliuss/Ex-Libris/pull/128))
* a book started and finished the same day no longer shows "0 jour" in the reading-pace stats ([#128](https://github.com/Fideliuss/Ex-Libris/pull/128))

## 2026-09-14

Pas de tag/version release-please ici (outil retiré, voir plus haut) :
juste la date de promotion `develop` -> `main`.

### Features

* replace the hardcoded 1:1 household pairing with a real multi-person household model (more than 2 members per household), with security-definer RPCs for invite/accept/decline/cancel/leave/remove-member/rename ([#112](https://github.com/Fideliuss/Ex-Libris/pull/112), [#113](https://github.com/Fideliuss/Ex-Libris/pull/113))
* redesign the sharing panel (Compte > Partage) around the new household model: member list, invite by friend code, pending invitations tab ([#114](https://github.com/Fideliuss/Ex-Libris/pull/114))
* generalize the "whose books" switcher on Collection and Stats from a binary mine/partner toggle to a dropdown/tab list covering every household member ([#115](https://github.com/Fideliuss/Ex-Libris/pull/115))
* add a Duo/Family pricing panel to the landing page (preview only, the app stays free), styled as Ex Libris plates (bronze/silver/gold/platinum) with a monthly/annual billing toggle ([#116](https://github.com/Fideliuss/Ex-Libris/pull/116))

## 2026-09-10

Pas de tag/version release-please ici (outil retiré, voir plus haut) :
juste la date de promotion `develop` -> `main`.

### Features

* consolidate every loose SQL file into the single baseline migration ([#103](https://github.com/Fideliuss/Ex-Libris/pull/103))
* rework Collection sort and filters: author filter, ascending/descending toggle, tome tie-break for series, reorganized sort menu, remembered per-user default ([#104](https://github.com/Fideliuss/Ex-Libris/pull/104))
* quick star-rating prompt right after marking a book "Lu" ([#105](https://github.com/Fideliuss/Ex-Libris/pull/105))
* bug-report link on the Account page ([#105](https://github.com/Fideliuss/Ex-Libris/pull/105))
* in-app "what's new" popup, shown once per account with full history and a permanent "Voir les nouveautes" entry point in Account ([#105](https://github.com/Fideliuss/Ex-Libris/pull/105))
* purchase price/date prompt when a book leaves the Wishlist status, and automatic cleanup of now-stale dates/price when a status change goes backward ([#105](https://github.com/Fideliuss/Ex-Libris/pull/105))
* dedicated "Succes" page at `/succes`, with the same mine/partner household toggle as Stats ([#106](https://github.com/Fideliuss/Ex-Libris/pull/106))
* separate Wishlist tab on the Collection page, no longer mixed into the main grid ([#107](https://github.com/Fideliuss/Ex-Libris/pull/107))
* scroll position restoration when returning to the Collection page ([#107](https://github.com/Fideliuss/Ex-Libris/pull/107))
* A-Z scroll index for the Titre/Auteur sorts, collapsible to a tap-to-open handle on mobile ([#107](https://github.com/Fideliuss/Ex-Libris/pull/107))
* migrate author/translator/illustrator from free-text to arrays, enabling multi-person credits (co-authors, multiple translators) with per-person filtering and autocomplete suggestions in the book form ([#110](https://github.com/Fideliuss/Ex-Libris/pull/110)); missed in the original 2026-09-10 entry, backfilled on 2026-09-14

### Bug Fixes

* alphabetical title/author grouping is now accent-insensitive, so an accented entry no longer splits a letter group in two ([#104](https://github.com/Fideliuss/Ex-Libris/pull/104))

## [1.4.0](https://github.com/Fideliuss/Ex-Libris/compare/v1.3.0...v1.4.0) (2026-08-28)


### Features

* legal pages, dark mode, and RGPD hardening ([#73](https://github.com/Fideliuss/Ex-Libris/issues/73)) ([5ed9c76](https://github.com/Fideliuss/Ex-Libris/commit/5ed9c766))
* add direct cover photo capture and sort authors by last name ([#69](https://github.com/Fideliuss/Ex-Libris/issues/69)) ([6308e03](https://github.com/Fideliuss/Ex-Libris/commit/6308e03))
* replace hardcoded household with a friend-code sharing system ([#68](https://github.com/Fideliuss/Ex-Libris/issues/68)) ([cf310ea](https://github.com/Fideliuss/Ex-Libris/commit/cf310ea))
* replace household switch pills with a single dropdown badge ([#67](https://github.com/Fideliuss/Ex-Libris/issues/67)) ([64a7314](https://github.com/Fideliuss/Ex-Libris/commit/64a7314))
* support importing from My Library (Excel) exports ([#64](https://github.com/Fideliuss/Ex-Libris/issues/64)) ([7865c56](https://github.com/Fideliuss/Ex-Libris/commit/7865c56))


### Bug Fixes

* scope household RLS to household rows, not just household requesters ([#66](https://github.com/Fideliuss/Ex-Libris/issues/66)) ([53ca567](https://github.com/Fideliuss/Ex-Libris/commit/53ca567))
* stop showing a phantom household partner to solo accounts ([#65](https://github.com/Fideliuss/Ex-Libris/issues/65)) ([14864ae](https://github.com/Fideliuss/Ex-Libris/commit/14864ae))


### Performance Improvements

* lazy-load routes to clear the 500 KB bundle warning ([#72](https://github.com/Fideliuss/Ex-Libris/issues/72)) ([f1e2bfe](https://github.com/Fideliuss/Ex-Libris/commit/f1e2bfe))

## [1.3.0](https://github.com/Fideliuss/Ex-Libris/compare/v1.2.0...v1.3.0) (2026-08-24)


### Features

* add a "Continuer avec Google" sign-in button ([#60](https://github.com/Fideliuss/Ex-Libris/issues/60)) ([3e134ca](https://github.com/Fideliuss/Ex-Libris/commit/3e134ca4db1d0ce1397aa18994310e263ef9f28c))
* label the add-book button on desktop, keep it compact on mobile ([#61](https://github.com/Fideliuss/Ex-Libris/issues/61)) ([4948066](https://github.com/Fideliuss/Ex-Libris/commit/4948066a917f552084f39a2792da8fd8a991109b))


### Bug Fixes

* keep the account badge anchored top-right on mobile ([#57](https://github.com/Fideliuss/Ex-Libris/issues/57)) ([105d82d](https://github.com/Fideliuss/Ex-Libris/commit/105d82d629aa24e82f6683b3a5f21e67f0cc32ef))

## [1.2.0](https://github.com/Fideliuss/Ex-Libris/compare/v1.1.1...v1.2.0) (2026-08-22)


### Features

* add a bookmark tab badge for the reading status ([#33](https://github.com/Fideliuss/Ex-Libris/issues/33)) ([24056ef](https://github.com/Fideliuss/Ex-Libris/commit/24056ef991d82ff3bedcea9554a9ac047db26979))
* add a Collection field, distinct from tags, with a migration tool ([#28](https://github.com/Fideliuss/Ex-Libris/issues/28)) ([4af5b59](https://github.com/Fideliuss/Ex-Libris/commit/4af5b598e1ed9ff1e2498c34bd6868a6276675b0))
* add a cover-wall mosaic to Stats ([#47](https://github.com/Fideliuss/Ex-Libris/issues/47)) ([def4e51](https://github.com/Fideliuss/Ex-Libris/commit/def4e513f238880336df785b14f9ae56f5d169de))
* add a filter by universe for comics ([#36](https://github.com/Fideliuss/Ex-Libris/issues/36)) ([6c8c3c1](https://github.com/Fideliuss/Ex-Libris/commit/6c8c3c1587a262dd46fd1ab9283c789a337f202b))
* add a GitHub-style reading heatmap to Stats ([#46](https://github.com/Fideliuss/Ex-Libris/issues/46)) ([bd7aaee](https://github.com/Fideliuss/Ex-Libris/commit/bd7aaeeb78c97f2337b071e47c17068c9b53d1a5))
* add a Par collection breakdown to the stats page ([#31](https://github.com/Fideliuss/Ex-Libris/issues/31)) ([16a32ff](https://github.com/Fideliuss/Ex-Libris/commit/16a32ff302766a105947a1788977d46302202e2b))
* add a period filter, reading-pace metrics, and ratings distribution to Stats ([#45](https://github.com/Fideliuss/Ex-Libris/issues/45)) ([e2839e1](https://github.com/Fideliuss/Ex-Libris/commit/e2839e1d06bdc013185f155d8397b9386b8f7247))
* add a type breakdown donut chart to Stats ([#48](https://github.com/Fideliuss/Ex-Libris/issues/48)) ([b840ce1](https://github.com/Fideliuss/Ex-Libris/commit/b840ce136ef92b26b12f6d5698638307cb5eca9a))
* add BNF catalog as a third ISBN lookup fallback ([#35](https://github.com/Fideliuss/Ex-Libris/issues/35)) ([4e2bbda](https://github.com/Fideliuss/Ex-Libris/commit/4e2bbda731c9967b649c28edaa3a9257e5150399))
* add translator and illustrator fields, distinct from author ([#25](https://github.com/Fideliuss/Ex-Libris/issues/25)) ([2508cc7](https://github.com/Fideliuss/Ex-Libris/commit/2508cc7a5a87bf0ba75d91cf73f2f1e5b1bd950c))
* color-coded status signal (wishlist=blue ribbon, reading=yellow, read=green stamp) ([#27](https://github.com/Fideliuss/Ex-Libris/issues/27)) ([29350e5](https://github.com/Fideliuss/Ex-Libris/commit/29350e5aab79facfd42d32930fba76a748890d5e))
* differentiate books/BD/comics/manga, with a universe field for comics ([#24](https://github.com/Fideliuss/Ex-Libris/issues/24)) ([d52923f](https://github.com/Fideliuss/Ex-Libris/commit/d52923f529b7d4acf23e6476f5499496b8e36052))
* multi-select tag filtering and bulk tag removal ([#29](https://github.com/Fideliuss/Ex-Libris/issues/29)) ([f79d092](https://github.com/Fideliuss/Ex-Libris/commit/f79d092a6fc26ad8d5516b397b5579db419a7bc5))
* redesign the Stats overview tab around a reading objective ([#50](https://github.com/Fideliuss/Ex-Libris/issues/50)) ([569e060](https://github.com/Fideliuss/Ex-Libris/commit/569e06006842d53e3ca228d5124ee5876210a72f))
* replace plain 'Chargement...' text with a floating-logo loading screen ([#42](https://github.com/Fideliuss/Ex-Libris/issues/42)) ([4e6f08d](https://github.com/Fideliuss/Ex-Libris/commit/4e6f08deae783a08b0b20f53b2cd08c9546d1bc3))
* reveal a selection circle on card hover as a shortcut into bulk-select ([#38](https://github.com/Fideliuss/Ex-Libris/issues/38)) ([f19ff58](https://github.com/Fideliuss/Ex-Libris/commit/f19ff58ea819283df8f1a93a5b275892c5c464a4))
* show translator/illustrator and date-added on the book detail page ([#44](https://github.com/Fideliuss/Ex-Libris/issues/44)) ([22b73d7](https://github.com/Fideliuss/Ex-Libris/commit/22b73d78f3425a61e80a9dc871334f62010e9725))
* slide-in panel transition when opening a book detail ([#41](https://github.com/Fideliuss/Ex-Libris/issues/41)) ([34df28a](https://github.com/Fideliuss/Ex-Libris/commit/34df28ac9876408e749fbbc6526b20813673d383))
* sort by volume number when a series filter is active ([#26](https://github.com/Fideliuss/Ex-Libris/issues/26)) ([ecad3bb](https://github.com/Fideliuss/Ex-Libris/commit/ecad3bbde05bba0147d8d2192903ee02dbef8501))
* split Stats into 3 tabs and redesign the library-composition panels ([#49](https://github.com/Fideliuss/Ex-Libris/issues/49)) ([ca5c200](https://github.com/Fideliuss/Ex-Libris/commit/ca5c2004e42cf74d87e5db490706f2c9fa0cd171))


### Bug Fixes

* header caused horizontal scroll on mobile ([#43](https://github.com/Fideliuss/Ex-Libris/issues/43)) ([2cd8c62](https://github.com/Fideliuss/Ex-Libris/commit/2cd8c629c99605414aceafceed59fb2e2b1cfc68))
* move quick status-change to the book detail page ([#37](https://github.com/Fideliuss/Ex-Libris/issues/37)) ([27143bb](https://github.com/Fideliuss/Ex-Libris/commit/27143bb74def677cd8d7350513edbfd855abdda1))
* navigating away and back to the collection lost all filters ([#34](https://github.com/Fideliuss/Ex-Libris/issues/34)) ([c0b8bd5](https://github.com/Fideliuss/Ex-Libris/commit/c0b8bd5b3594f830bc64cf420aa75bec0c264b65))
* reset ErrorBoundary on route change and show friendlier error messages ([#23](https://github.com/Fideliuss/Ex-Libris/issues/23)) ([f2374a5](https://github.com/Fideliuss/Ex-Libris/commit/f2374a5b2ef48c4bec05992d5916560fd90072ef))
* saving an edit then clicking Retour landed back on the edit form ([#40](https://github.com/Fideliuss/Ex-Libris/issues/40)) ([d5b5777](https://github.com/Fideliuss/Ex-Libris/commit/d5b5777df10263b7771b149cd5c3d0dc82c2fc4b))
* stop cropping book covers whose aspect ratio doesn't match the 2:3 box ([#39](https://github.com/Fideliuss/Ex-Libris/issues/39)) ([6057a4b](https://github.com/Fideliuss/Ex-Libris/commit/6057a4b51a2dbc8e1e851e80c58aa8d4e38b4d27))
* use pill multi-select for bulk tag removal ([#30](https://github.com/Fideliuss/Ex-Libris/issues/30)) ([e4117be](https://github.com/Fideliuss/Ex-Libris/commit/e4117be0dd38e18a7098d75d19a9c0402031a6b4))
* wishlist ribbon showed a chopped-off end on narrower cards ([#32](https://github.com/Fideliuss/Ex-Libris/issues/32)) ([e56c199](https://github.com/Fideliuss/Ex-Libris/commit/e56c19948d4f923d03ee9b29816b7494c4dc2024))

## [1.1.1](https://github.com/Fideliuss/Ex-Libris/compare/v1.1.0...v1.1.1) (2026-08-20)


### Bug Fixes

* look up the actual release-please PR head SHA instead of the workflow_run's own commit ([#16](https://github.com/Fideliuss/Ex-Libris/issues/16)) ([1c0d494](https://github.com/Fideliuss/Ex-Libris/commit/1c0d4948cc489ebe239d98046f285000977c3707))

## [1.1.0](https://github.com/Fideliuss/Ex-Libris/compare/v1.0.0...v1.1.0) (2026-08-20)


### Features

* run build check on release-please PRs via workflow_run ([54073fe](https://github.com/Fideliuss/Ex-Libris/commit/54073fe260a830873f19751a1a76e2c15775e44b))
* run the build check on release-please PRs via workflow_run ([#13](https://github.com/Fideliuss/Ex-Libris/issues/13)) ([1cf1bdb](https://github.com/Fideliuss/Ex-Libris/commit/1cf1bdb3e93aa87d8cabb283898531ef65424608))

## 1.0.0 (2026-08-20)


### Features

* add bulk selection for batch delete, status change, and tag add ([#6](https://github.com/Fideliuss/Ex-Libris/issues/6)) ([643eebc](https://github.com/Fideliuss/Ex-Libris/commit/643eebcd71d734f2095447c377db7d3abac71e75))
* add household sharing between Brayan and Bradley ([#4](https://github.com/Fideliuss/Ex-Libris/issues/4)) ([5e56d3a](https://github.com/Fideliuss/Ex-Libris/commit/5e56d3a5c7e896b7b087426ccb5e9fce70b19620))
* add PWA support with installable manifest and app shell caching ([#3](https://github.com/Fideliuss/Ex-Libris/issues/3)) ([e327669](https://github.com/Fideliuss/Ex-Libris/commit/e3276697521a9d472fa9d57c70b52ee5e399cc26))
* add sort options to the collection view ([#5](https://github.com/Fideliuss/Ex-Libris/issues/5)) ([5928d44](https://github.com/Fideliuss/Ex-Libris/commit/5928d441c2d9eac4ca46af52ba497f422597cd30))


### Bug Fixes

* pin release-please target-branch to main ([3caf423](https://github.com/Fideliuss/Ex-Libris/commit/3caf423355b56558dd676e03f44a4616f0f25ce8))
* pin release-please target-branch to main ([#9](https://github.com/Fideliuss/Ex-Libris/issues/9)) ([20029fe](https://github.com/Fideliuss/Ex-Libris/commit/20029feaaa2e9d099e8950c2bb3dd910f32ec8e1))
* surface the actual Supabase sign-in error instead of a generic message ([#7](https://github.com/Fideliuss/Ex-Libris/issues/7)) ([0ce3b73](https://github.com/Fideliuss/Ex-Libris/commit/0ce3b73a2f68899e698cbd9fd390970a3582c675))
