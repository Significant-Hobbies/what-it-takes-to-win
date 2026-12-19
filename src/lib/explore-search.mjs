// Fold marks on Latin letters only. Other scripts can depend on those marks.
export function searchKey(text) {
  return text.toLowerCase().normalize("NFD").replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC");
}

export function nameRank(person, key, spelling) {
  if (person.nameKey === key) return person.name.toLowerCase().normalize("NFC") === spelling ? 0 : 1;
  if (person.nameKey.startsWith(key)) return 2;
  if (person.nameKey.includes(key)) return 3;
  return 4;
}
