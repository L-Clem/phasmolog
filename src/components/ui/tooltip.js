// Use the top layer so a dialog or a scrolling toolbar cannot clip the label.
export function tooltip(node, label) {
  let tip;
  function hide() {
    if (!tip) return;
    tip.remove();
    tip = undefined;
    window.removeEventListener('scroll', hide, true);
    window.removeEventListener('resize', hide);
    document.removeEventListener('keydown', escape);
  }
  function escape(event) {
    if (event.key === 'Escape') hide();
  }
  function show() {
    if (!label || tip) return;
    const caption = node.querySelector('.action-label');
    if (caption && caption.offsetWidth > 1) return;
    tip = document.createElement('span');
    tip.className = 'action-tooltip';
    tip.textContent = label === true ? caption?.textContent : label;
    tip.setAttribute('aria-hidden', 'true');
    tip.setAttribute('popover', 'manual');
    (node.closest('dialog') || document.body).append(tip);
    tip.showPopover?.();
    const box = node.getBoundingClientRect();
    const x = box.left + (box.width - tip.offsetWidth) / 2;
    tip.style.left = Math.max(8, Math.min(x, innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top = (box.top < tip.offsetHeight + 8
      ? box.bottom + 6 : box.top - tip.offsetHeight - 6) + 'px';
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    document.addEventListener('keydown', escape);
  }
  function focus() {
    if (node.matches(':focus-visible')) show();
  }
  function enter(event) {
    if (event.pointerType === 'mouse') show();
  }
  const events = { pointerenter: enter, pointerleave: hide, blur: hide, focus, click: hide };
  function listen(enabled) {
    for (const [type, handler] of Object.entries(events)) {
      if (enabled) node.addEventListener(type, handler);
      else node.removeEventListener(type, handler);
    }
  }
  listen(label);
  return {
    update(value) { hide(); label = value; listen(label); },
    destroy() {
      hide();
      listen(false);
    }
  };
}
