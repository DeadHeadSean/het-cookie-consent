<?php
/**
 * HET Cookie Consent (MU) — Single Source of Truth
 * - Injects banner HTML
 * - Loads het-cookie-consent.css (correct filename)
 * - Adds HEAD <link> fallback + console logs
 * - Enqueues JS (cookie-consent.js) אם קיים
 */

if (!defined('ABSPATH')) exit;

/** 0) fbq guard מוקדם */
add_action('wp_head', function () { ?>
  <script>
    (function(){
      if (!window.fbq || !window.fbq.__hetGuarded) {
        function noop(){} noop.__hetGuarded = true;
        window.fbq = noop; window._fbq = noop;
      }
      console.log('HET MU: fbq guard in head');
    })();
  </script>
<?php }, 0);

/** 1) CSS HEAD link ישיר + noscript + בדיקה */
add_action('wp_head', function () {
  // ה-URL המדויק לפי הנתיב שנתת
  $css_url = set_url_scheme( content_url('/mu-cc-assets/het-cookie-consent.css'), 'https' );
  echo '<link rel="stylesheet" id="het-cookie-consent-css" href="' . esc_url($css_url) . '" media="all" />' . "\n";
  echo "<script>console.log('HET MU: CSS HEAD link → " . esc_js($css_url) . "');</script>\n";
  echo '<noscript><link rel="stylesheet" href="'.esc_url($css_url).'" /></noscript>' . "\n";
}, 5);

/** 2) Enqueue assets (אותו CSS נכון + JS אם קיים) */
add_action('wp_enqueue_scripts', function () {
  $base_url  = trailingslashit( content_url('mu-cc-assets') );
  $base_path = trailingslashit( WP_CONTENT_DIR . '/mu-cc-assets' );

  // CSS -- השם הנכון!
  $css_fs  = $base_path . 'het-cookie-consent.css';
  $css_url = $base_url  . 'het-cookie-consent.css';
  if (file_exists($css_fs)) {
    wp_enqueue_style('het-cookie-consent', $css_url, [], @filemtime($css_fs) ?: null);
    printf("<script>console.log('HET MU: enqueue CSS → %s');</script>\n", esc_js($css_url));
  } else {
    echo "<script>console.warn('HET MU: CSS NOT FOUND at ".esc_js($css_fs)."');</script>\n";
    error_log('HET MU: CSS not found => '.$css_fs);
  }

  // JS
  $js_fs  = $base_path . 'cookie-consent.js';
  $js_url = $base_url  . 'cookie-consent.js';
  if (file_exists($js_fs)) {
    wp_enqueue_script('het-cookie-consent', $js_url, [], @filemtime($js_fs) ?: null, true);
    printf("<script>console.log('HET MU: enqueue JS → %s');</script>\n", esc_js($js_url));
  } else {
    echo "<script>console.warn('HET MU: JS not found at ".esc_js($js_fs)."');</script>\n";
  }
}, 20);

/** 3) HTML של הבאנר (אחד) */
add_action('wp_footer', function () { ?>
  <!-- HET Cookie Banner -->
  <div id="cookie-banner" class="cookie-banner" role="dialog" aria-live="polite" aria-label="הסכמת עוגיות" hidden data-state="closed">
    <div class="cb-inner" dir="rtl">
      <div class="cb-text">
        <h3 class="cb-title">אנחנו משתמשים בעוגיות</h3>
        <p class="cb-desc">
          עוגיות הכרחיות פועלות תמיד. אנליטיקס ושיווק (כמו Meta Pixel) יופעלו רק אם תאשרו.
          קראו את <a href="/מדיניות-פרטיות" class="cb-link">מדיניות הפרטיות</a>.
        </p>
      </div>

      <div class="cb-actions">
        <button id="cb-reject" class="cb-btn cb-btn--ghost" type="button">רק הכרחי</button>
        <button id="cb-accept-all" class="cb-btn cb-btn--primary" type="button">אישור הכול</button>

        <button id="cb-acc-toggle" class="cb-acc-toggle" type="button" aria-expanded="false" aria-controls="cb-acc-panel">
          התאמה אישית <span class="cb-acc-icon" aria-hidden="true">▸</span>
        </button>
      </div>

      <div id="cb-acc-panel" class="cb-acc-panel" hidden>
        <div class="cb-options">
          <label class="cb-opt cb-opt--locked">
            <input type="checkbox" checked disabled><span>הכרחי</span>
          </label>
          <label class="cb-opt">
            <input type="checkbox" id="consent-analytics"><span>אנליטיקס</span>
          </label>
          <label class="cb-opt">
            <input type="checkbox" id="consent-marketing"><span>שיווק</span>
          </label>
        </div>

        <div class="cb-actions-row">
          <button id="cb-accept-sel" class="cb-btn cb-btn--primary" type="button">שמירת העדפות</button>
        </div>
      </div>
    </div>
  </div>
  <script>console.log('HET MU: banner HTML injected');</script>
<?php }, 9999);
