const now = Date.now()

export const daysFromNowIso = (days) => new Date(now + days * 86400000).toISOString()
export const hoursFromNowIso = (hours) => new Date(now + hours * 3600000).toISOString()
export const hoursAgoIso = (hours) => new Date(now - hours * 3600000).toISOString()
