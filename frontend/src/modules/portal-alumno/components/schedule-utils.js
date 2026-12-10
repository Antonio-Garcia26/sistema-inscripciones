export function wouldExceedCreditLimit(selectedGroups, offering, maxCredits) {
  if (typeof maxCredits !== 'number' || !Number.isFinite(maxCredits)) {
    return false
  }

  const creditsFromOtherOfferings = selectedGroups
    .filter((group) => group.code !== offering.code)
    .reduce((total, group) => total + group.credits, 0)

  return creditsFromOtherOfferings + offering.credits > maxCredits
}
