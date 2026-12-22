/**
 * For links to another page that can be clicked while scrolled down: the new page would otherwise
 * open halfway. With a key held the link opens elsewhere, and this page stays as it is.
 */
export function toTop(event: React.MouseEvent) {
  if (!event.metaKey && !event.ctrlKey && !event.shiftKey) document.documentElement.scrollTop = 0
}
