// A book's publish date is a year (2018, "49", "-500"), a full date
// ("2018-01-01") or free text ("c. 375 BCE"). Only a year after the current one
// is unpublished; a value with no leading year is never hidden.
export const isPublishedByYear = (publishDate, currentYear = new Date().getFullYear()) =>
  !(parseInt(publishDate, 10) > currentYear);
