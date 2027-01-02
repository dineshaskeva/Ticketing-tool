/** "Good morning" / "Good afternoon" / "Good evening" for the current time. */
export function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** Today's date: short is "Sat, 2 Jan 2027", long is "Saturday, 2 January 2027". */
export function getTodayLabel(length = 'short') {
  return new Date().toLocaleDateString('en-IN', {
    weekday: length,
    day: 'numeric',
    month: length,
    year: 'numeric',
  })
}
