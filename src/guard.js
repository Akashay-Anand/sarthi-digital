// Apps that let someone else see and control this computer.
const REMOTE_APPS = {
  AnyDesk: /anydesk/i,
  TeamViewer: /teamviewer/i,
  "Quick Assist": /quick assist/i,
  RustDesk: /rustdesk/i,
  UltraViewer: /ultraviewer/i,
};

const BROWSER = /(chrome|edge|firefox|brave|opera)\s*$/i;
const BANK_PAGE = /\bbank|banking\b|बैंक|onlinesbi|\byono\b|\bupi\b|\bpaytm\b|\bphonepe\b|\bbhim\b/i;

/**
 * Looks at the names of the open windows for the most common remote access scam:
 * a screen sharing app open at the same time as a bank page.
 * Returns the app's name, or null when all is well.
 */
export function findRemoteAppNearBank(windowNames) {
  if (!windowNames.some((name) => BANK_PAGE.test(name))) return null;

  // A web page about AnyDesk is not AnyDesk itself.
  const apps = windowNames.filter((name) => !BROWSER.test(name));
  const found = Object.entries(REMOTE_APPS).find(([, pattern]) => apps.some((name) => pattern.test(name)));
  return found?.[0] ?? null;
}

export function alarmText(appName) {
  return `रुकिए! ${appName} और बैंक का पेज साथ में खुले हैं। कोई और आपकी स्क्रीन देख सकता है। पासवर्ड या OTP मत डालिए, और ${appName} बंद कर दीजिए। फ़ोन पर किसी ने ऐसा करने को कहा है, तो फ़ोन काट दीजिए।`;
}
