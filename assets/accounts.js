// Only the family introduction abbreviates a Korean full name.
window.weddingGivenName = name => (name || '').trim().replace(/^[가-힣]\s*(?=[가-힣]+$)/u, '');

// Both the invitation and its editor resolve empty holder fields from the same names.
window.weddingAccount = (person, side, account) => {
  const names = new Map([['아버지', person.father], ['어머니', person.mother], [side, person.name]]);
  const explicit = account.holder?.trim() || '';
  // Older invitations stored a holder but did not have a relationship field.
  const relation = account.relation?.trim() ??
    ([...names].find(([,name]) => name && name === explicit)?.[0] || '');
  const familyName = names.get(relation) || '';
  return {relation, familyName, holder:explicit || familyName};
};
