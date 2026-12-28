// The window's words come from the app (ViewController.swift), which knows
// the reader's language and whether Safari has the extension on.
function show(language, text, open) {
  document.documentElement.lang = language;
  document.getElementById('state').textContent = text;
  const button = document.getElementById('open');
  button.textContent = open;
  button.hidden = false;
}
document.getElementById('open').addEventListener('click', () => webkit.messageHandlers.controller.postMessage('open-settings'));
