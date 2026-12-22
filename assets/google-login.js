// Tombol resmi Google (Google Identity Services) untuk SobatKarya.
// Login terjadi di domain sobatkarya.my.id; token Google diteruskan ke
// Supabase Auth oleh halaman pemanggil (signInWithIdToken).
(function () {
  var CLIENT_ID = '946490273299-p4q2tsd989m1ciget3je2lshvpu9qt5c.apps.googleusercontent.com';
  var scriptPromise = null;
  var initPromise = null;
  var rawNonce = '';
  var credentialHandler = null;
  var errorHandler = null;

  function loadScript() {
    if (window.google && window.google.accounts && window.google.accounts.id) {
      return Promise.resolve();
    }
    if (!scriptPromise) {
      scriptPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        s.onload = resolve;
        s.onerror = function () { scriptPromise = null; reject(new Error('gsi-load')); };
        document.head.appendChild(s);
      });
    }
    return scriptPromise;
  }

  function makeNonce() {
    var bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    rawNonce = Array.from(bytes, function (b) {
      return b.toString(16).padStart(2, '0');
    }).join('');
    return crypto.subtle
      .digest('SHA-256', new TextEncoder().encode(rawNonce))
      .then(function (buf) {
        return Array.from(new Uint8Array(buf), function (b) {
          return b.toString(16).padStart(2, '0');
        }).join('');
      });
  }

  function init() {
    if (!initPromise) {
      initPromise = loadScript()
        .then(makeNonce)
        .then(function (hashedNonce) {
          window.google.accounts.id.initialize({
            client_id: CLIENT_ID,
            callback: function (response) {
              if (response && response.credential && credentialHandler) {
                credentialHandler(response.credential, rawNonce);
              } else if (errorHandler) {
                errorHandler(new Error('no-credential'));
              }
            },
            nonce: hashedNonce,
            auto_select: false,
            cancel_on_tap_outside: true,
            use_fedcm_for_prompt: true,
            context: 'signin'
          });
        })
        .catch(function (err) {
          initPromise = null;
          throw err;
        });
    }
    return initPromise;
  }

  // render(element, onCredential(credential, rawNonce), onError)
  function render(element, onCredential, onError) {
    if (!element) return;
    credentialHandler = onCredential;
    errorHandler = onError || null;
    element.innerHTML = '';
    init()
      .then(function () {
        window.google.accounts.id.renderButton(element, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          logo_alignment: 'left',
          locale: 'id',
          width: Math.min(360, Math.max(240, element.clientWidth || 320))
        });
      })
      .catch(function (err) {
        if (errorHandler) errorHandler(err);
      });
  }

  window.SobatKaryaGoogleLogin = { render: render };
})();
