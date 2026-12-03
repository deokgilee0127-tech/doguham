/**
 * Pro license via Gumroad license keys (no server, no account).
 * Fill TC_GUMROAD_PRODUCT_ID and TC_BUY_URL after the Gumroad product exists.
 */

var TC_GUMROAD_PRODUCT_ID = 'REPLACE_WITH_GUMROAD_PRODUCT_ID';
var TC_BUY_URL = 'https://deokgi.gumroad.com/l/tablecraft-pro';
var TC_PRICE = '$7.99';
var TC_REVERIFY_MS = 7 * 864e5;

function tcLicenseVerify(key, increment) {
  try {
    var res = UrlFetchApp.fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'post',
      payload: {
        product_id: TC_GUMROAD_PRODUCT_ID,
        license_key: key,
        increment_uses_count: increment ? 'true' : 'false'
      },
      muteHttpExceptions: true
    });
    var j = {};
    try { j = JSON.parse(res.getContentText()); } catch (e) {}
    var p = j.purchase || {};
    var valid = j.success === true && !p.refunded && !p.chargebacked &&
      !p.subscription_ended_at && !p.subscription_failed_at;
    if (valid) return { ok: true };
    return { ok: false, error: res.getResponseCode() >= 500 ? 'network' : 'invalid' };
  } catch (e) {
    return { ok: false, error: 'network' };
  }
}

function activateLicense(key) {
  key = String(key || '').trim();
  if (!key) return { ok: false, error: 'invalid' };
  var r = tcLicenseVerify(key, true);
  if (r.ok) {
    PropertiesService.getUserProperties().setProperties({
      tc_key: key, tc_pro: '1', tc_verified: String(Date.now())
    });
  }
  return r;
}

/** Pro if a key was activated. Re-checks weekly; only a definite "invalid" (refund) turns Pro off. */
function tcIsPro() {
  var props = PropertiesService.getUserProperties();
  if (props.getProperty('tc_pro') !== '1') return false;
  var last = Number(props.getProperty('tc_verified') || 0);
  if (Date.now() - last > TC_REVERIFY_MS) {
    var r = tcLicenseVerify(props.getProperty('tc_key') || '', false);
    if (r.ok) props.setProperty('tc_verified', String(Date.now()));
    else if (r.error === 'invalid') { props.setProperty('tc_pro', '0'); return false; }
  }
  return true;
}

function deactivateLicense() {
  PropertiesService.getUserProperties().deleteProperty('tc_pro');
  PropertiesService.getUserProperties().deleteProperty('tc_key');
  return { ok: true };
}
