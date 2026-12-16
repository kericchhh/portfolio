export const newTab = (url: string): '_blank' | undefined =>
  /^https?:\/\//i.test(url) ? '_blank' : undefined
