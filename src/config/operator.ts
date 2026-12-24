/**
 * Public beta identity. Keep the legal entity here for later updates,
 * and leave it unpublished until a reviewed release asks for it.
 */
export const operatorIdentity = {
  publicBrand: 'Chereka Chewata',
  publicOperatorLabel: 'the Chereka Chewata team',
  supportTelegramUsername: 'cherekachewatabot',
  publishLegalEntity: false,
  legalEntityName: '',
  legalEntityAddress: '',
  legalEntityRegistration: '',
} as const;

export function publicOperatorName() {
  if (operatorIdentity.publishLegalEntity && operatorIdentity.legalEntityName) {
    return operatorIdentity.legalEntityName;
  }
  return operatorIdentity.publicOperatorLabel;
}
