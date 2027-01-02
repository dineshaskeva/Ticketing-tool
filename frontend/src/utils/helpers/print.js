/** Prints one element alone, without the page around it. "Save as PDF" is a choice in the print window. */
export function printElement(element) {
  if (!element) return
  const root = document.createElement('div')
  root.className = 'print-root'
  root.append(element.cloneNode(true))
  document.body.append(root)
  // print() waits until the window is closed
  window.print()
  root.remove()
}
