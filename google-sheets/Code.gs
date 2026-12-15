/**
 * Edenya-Afrik — Livre comptable Google Sheets
 *
 * Synchronise automatiquement (toutes les 10 minutes) les commandes de la boutique
 * depuis Supabase vers ce classeur :
 *   - « Commandes »  : une ligne par commande (montant, coût d'achat, part livreur, bénéfice)
 *   - « Produits »   : prix de vente, prix d'achat, part livreur, marge unitaire
 *   - « Résumé »     : chiffres par mois (CA encaissé, achats, livreurs, dépenses, résultat net)
 *   - « Dépenses »   : VOS dépenses à saisir à la main (pub Facebook, transport, emballages…).
 *                      Cet onglet n'est jamais effacé par la synchronisation.
 *
 * Installation (une seule fois) :
 *   1. Extensions > Apps Script, coller ce fichier à la place du contenu, enregistrer.
 *   2. Recharger le classeur : un menu « Edenya-Afrik » apparaît.
 *   3. Edenya-Afrik > Configurer : coller l'URL Supabase, la clé publique (anon) et le jeton
 *      (SQL : select value from settings where key = 'sheets_token';).
 *   4. Autoriser le script quand Google le demande.
 *
 * E-mail à chaque commande (facultatif) :
 *   5. Déployer > Nouveau déploiement > Application Web. Exécuter en tant que : Moi.
 *      Qui a accès : Tout le monde. Déployer, autoriser.
 *   6. Edenya-Afrik > Activer les e-mails de commande : copier l’adresse affichée et la coller
 *      dans Netlify, variable ORDER_WEBHOOK_URL, puis redéployer le site.
 */

var SHEET_ORDERS = 'Commandes';
var SHEET_PRODUCTS = 'Produits';
var SHEET_SUMMARY = 'Résumé';
var SHEET_EXPENSES = 'Dépenses';
var MONEY = '#,##0 "F"';
var NOTIFY_EMAIL = 'mehintomarion503@gmail.com'; // destinataire des e-mails de commande
var ADMIN_URL = 'https://edenya-afrik.netlify.app/admin';
var DEFAULT_SUPABASE_URL = 'https://rzivwtxapzzlfhinbfnt.supabase.co';
var DEFAULT_SUPABASE_KEY = 'sb_publishable_VSU1wuAAModQ37potKImVQ_rJZYHbEh';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Edenya-Afrik')
    .addItem('Synchroniser maintenant', 'syncNow')
    .addItem('Configurer…', 'setup')
    .addItem('Activer les e-mails de commande', 'showWebhookUrl')
    .addToUi();
}

function setup() {
  var ui = SpreadsheetApp.getUi();
  var props = PropertiesService.getScriptProperties();
  var ask = function (title, key) {
    var current = props.getProperty(key) ? ' (laisser vide pour garder la valeur actuelle)' : '';
    var r = ui.prompt('Configuration', title + current, ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK) throw new Error('Configuration annulée');
    var v = r.getResponseText().trim();
    if (v) props.setProperty(key, v);
  };
  if (!props.getProperty('SUPABASE_URL')) props.setProperty('SUPABASE_URL', DEFAULT_SUPABASE_URL);
  if (!props.getProperty('SUPABASE_ANON_KEY')) props.setProperty('SUPABASE_ANON_KEY', DEFAULT_SUPABASE_KEY);
  ask('Jeton de synchronisation (table settings, clé sheets_token)', 'SHEETS_TOKEN');

  // Déclencheur automatique toutes les 10 minutes (un seul)
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'syncNow') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('syncNow').timeBased().everyMinutes(10).create();

  syncNow();
  ui.alert('C’est prêt ! Le classeur se met à jour automatiquement toutes les 10 minutes.');
}

function rpc_(fn) {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('SUPABASE_URL');
  var key = props.getProperty('SUPABASE_ANON_KEY');
  var token = props.getProperty('SHEETS_TOKEN');
  if (!url || !key || !token) throw new Error('Script non configuré : menu Edenya-Afrik > Configurer');
  var res = UrlFetchApp.fetch(url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: key, Authorization: 'Bearer ' + key },
    payload: JSON.stringify({ p_token: token }),
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() >= 300) throw new Error('Supabase ' + res.getResponseCode() + ' : ' + res.getContentText());
  return JSON.parse(res.getContentText());
}

function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function writeTable_(sh, headers, rows) {
  sh.clearContents();
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#0e5a5f').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  if (rows.length) sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
  var extra = sh.getMaxRows() - (rows.length + 1);
  if (extra > 0) sh.getRange(rows.length + 2, 1, extra, sh.getMaxColumns()).clearContent();
}

function toDate_(iso) {
  return iso ? new Date(iso) : '';
}

function monthKey_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM');
}

function syncNow() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var orders = rpc_('ledger_export');
    var products = rpc_('products_export');

    // ---- Commandes
    var sh = sheet_(SHEET_ORDERS);
    var headers = ['Référence', 'Date commande', 'Date livraison', 'Statut', 'Client', 'Téléphone', 'Ville', 'Adresse', 'Produits', 'Articles',
      'Montant commande', 'Coût d’achat', 'Part livreur', 'Bénéfice prévu', 'CA encaissé', 'Bénéfice réel'];
    var rows = orders.map(function (o) {
      return [o.reference, toDate_(o.date_commande), toDate_(o.date_livraison), o.statut, o.client, "'" + o.telephone, o.ville, o.adresse, o.produits,
        o.articles, o.montant_commande, o.cout_achat, o.part_livreur, o.benefice_prevu, o.ca_encaisse, o.benefice_reel];
    }).reverse(); // plus récentes en haut
    writeTable_(sh, headers, rows);
    if (rows.length) {
      sh.getRange(2, 2, rows.length, 2).setNumberFormat('dd/MM/yyyy HH:mm');
      sh.getRange(2, 11, rows.length, 6).setNumberFormat(MONEY);
    }
    var colors = { 'nouvelle': '#fff0e3', 'confirmée': '#e6f0ff', 'expédiée': '#efe7ff', 'livrée': '#e3f5ea', 'annulée': '#fde8e6', 'retournée': '#fde8e6' };
    if (rows.length) sh.getRange(2, 4, rows.length, 1).setBackgrounds(rows.map(function (r) { return [colors[r[3]] || '#ffffff']; }));
    sh.autoResizeColumns(1, 8);

    // ---- Produits
    var sp = sheet_(SHEET_PRODUCTS);
    writeTable_(sp, ['Produit', 'En ligne', 'Prix de vente', 'Prix barré', 'Prix d’achat', 'Part livreur', 'Marge unitaire', 'Marge %'],
      products.map(function (p) {
        return [p.produit, p.actif ? 'Oui' : 'Non', p.prix_vente, p.prix_barre || '', p.prix_achat, p.part_livreur, p.marge_unitaire,
          p.prix_vente ? p.marge_unitaire / p.prix_vente : 0];
      }));
    if (products.length) {
      sp.getRange(2, 3, products.length, 5).setNumberFormat(MONEY);
      sp.getRange(2, 8, products.length, 1).setNumberFormat('0%');
    }
    sp.autoResizeColumns(1, 8);

    // ---- Dépenses (créé une fois, jamais effacé)
    var se = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_EXPENSES);
    if (!se) {
      se = sheet_(SHEET_EXPENSES);
      se.getRange(1, 1, 1, 4).setValues([['Date', 'Libellé', 'Catégorie', 'Montant']]).setFontWeight('bold').setBackground('#e8772e').setFontColor('#ffffff');
      se.setFrozenRows(1);
      se.getRange('A2:A').setNumberFormat('dd/MM/yyyy');
      se.getRange('D2:D').setNumberFormat(MONEY);
      se.getRange(2, 1, 1, 4).setValues([[new Date(), 'Exemple : publicité Facebook (à supprimer)', 'Publicité', 0]]);
      se.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation()
        .requireValueInList(['Publicité', 'Transport', 'Emballage', 'Stock', 'Téléphone / internet', 'Autre'], true).build());
    }
    var expenses = {};
    var ev = se.getLastRow() > 1 ? se.getRange(2, 1, se.getLastRow() - 1, 4).getValues() : [];
    ev.forEach(function (r) {
      if (r[0] instanceof Date && Number(r[3])) {
        var k = monthKey_(r[0]);
        expenses[k] = (expenses[k] || 0) + Number(r[3]);
      }
    });

    // ---- Résumé mensuel (seules les commandes livrées comptent dans le CA et le bénéfice)
    var months = {};
    orders.forEach(function (o) {
      var k = monthKey_(new Date(o.date_livraison || o.date_commande));
      var m = months[k] || (months[k] = { recues: 0, livrees: 0, annulees: 0, ca: 0, achats: 0, livreurs: 0 });
      m.recues++;
      if (o.statut === 'livrée') { m.livrees++; m.ca += o.montant_commande; m.achats += o.cout_achat; m.livreurs += o.part_livreur; }
      if (o.statut === 'annulée' || o.statut === 'retournée') m.annulees++;
    });
    Object.keys(expenses).forEach(function (k) { months[k] = months[k] || { recues: 0, livrees: 0, annulees: 0, ca: 0, achats: 0, livreurs: 0 }; });
    var keys = Object.keys(months).sort().reverse();
    var sr = sheet_(SHEET_SUMMARY);
    var sumRows = keys.map(function (k) {
      var m = months[k];
      var dep = expenses[k] || 0;
      var marge = m.ca - m.achats - m.livreurs;
      return [k, m.recues, m.livrees, m.annulees, m.ca, m.achats, m.livreurs, marge, dep, marge - dep];
    });
    var tot = sumRows.reduce(function (t, r) { for (var i = 1; i < r.length; i++) t[i] += r[i]; return t; }, ['TOTAL', 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    writeTable_(sr, ['Mois', 'Commandes reçues', 'Livrées', 'Annulées / retours', 'CA encaissé', 'Coût d’achat', 'Livreurs', 'Marge brute', 'Autres dépenses', 'Résultat net'],
      sumRows.concat([tot]));
    var n = sumRows.length + 1;
    sr.getRange(2, 5, n, 6).setNumberFormat(MONEY);
    sr.getRange(n + 1, 1, 1, 10).setFontWeight('bold').setBackground('#f4efe6');
    sr.getRange(n + 3, 1, 1, 2).setValues([['Dernière synchronisation', new Date()]]);
    sr.getRange(n + 3, 2).setNumberFormat('dd/MM/yyyy HH:mm');
    sr.autoResizeColumns(1, 10);
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------- E-mail à chaque commande
function webhookKey_() {
  var props = PropertiesService.getScriptProperties();
  var k = props.getProperty('WEBHOOK_KEY');
  if (!k) { k = Utilities.getUuid().replace(/-/g, ''); props.setProperty('WEBHOOK_KEY', k); }
  return k;
}

function showWebhookUrl() {
  var ui = SpreadsheetApp.getUi();
  var base = ScriptApp.getService().getUrl();
  if (!base) {
    ui.alert('Déployez d’abord le script : Déployer > Nouveau déploiement > Application Web (Exécuter en tant que : Moi, Accès : Tout le monde).');
    return;
  }
  ui.prompt('Adresse à coller dans Netlify (variable ORDER_WEBHOOK_URL)', base + '?key=' + webhookKey_(), ui.ButtonSet.OK);
}

function doPost(e) {
  var key = e && e.parameter ? e.parameter.key : '';
  if (!key || key !== PropertiesService.getScriptProperties().getProperty('WEBHOOK_KEY')) {
    return ContentService.createTextOutput('refusé');
  }
  var o = JSON.parse(e.postData.contents);
  var fmt = function (n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' F'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lines = (o.items || []).map(function (i) {
    return '<tr><td style="padding:6px 0">' + esc(i.product_name) + ' × ' + i.quantity + (i.free_units ? ' <span style="color:#1fa855">(' + i.free_units + ' offert)</span>' : '') +
      '</td><td style="padding:6px 0;text-align:right">' + fmt(i.line_total) + '</td></tr>';
  }).join('');
  var wa = 'https://wa.me/' + String(o.phone).replace(/\D/g, '');
  var html =
    '<div style="font-family:Arial,sans-serif;max-width:520px;color:#16201e">' +
    '<h2 style="color:#0e5a5f;margin:0 0 4px">Nouvelle commande ' + esc(o.reference) + '</h2>' +
    '<p style="font-size:22px;font-weight:bold;margin:0 0 16px">' + fmt(o.total) + ' à encaisser</p>' +
    '<table style="width:100%;border-collapse:collapse;border-top:1px solid #ddd;border-bottom:1px solid #ddd">' + lines + '</table>' +
    '<p style="margin:16px 0 4px"><b>' + esc(o.customer_name) + '</b><br>' + esc(o.phone) + '<br>' +
    esc(o.zone_label || o.zone) + ' — ' + esc(o.address) + '</p>' +
    (o.note ? '<p style="color:#555">« ' + esc(o.note) + ' »</p>' : '') +
    '<p style="margin-top:18px"><a href="tel:' + esc(o.phone) + '" style="background:#0e5a5f;color:#fff;padding:10px 16px;border-radius:20px;text-decoration:none">Appeler</a> ' +
    '<a href="' + wa + '" style="background:#1fa855;color:#fff;padding:10px 16px;border-radius:20px;text-decoration:none">WhatsApp</a> ' +
    '<a href="' + ADMIN_URL + '" style="color:#0e5a5f">Ouvrir l’admin</a></p>' +
    (o.saved === false ? '<p style="color:#c0392b"><b>Attention :</b> cette commande n’a pas pu être enregistrée dans l’admin. Notez-la.</p>' : '') +
    '</div>';
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    subject: '🛒 Commande ' + o.reference + ' — ' + fmt(o.total) + ' — ' + (o.zone_label || o.zone),
    htmlBody: html,
    name: 'Edenya-Afrik',
  });
  return ContentService.createTextOutput('ok');
}
