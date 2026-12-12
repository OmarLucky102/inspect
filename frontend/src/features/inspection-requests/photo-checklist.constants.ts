export type StandardPhotoChecklistKey =
  | 'licensePhoto'
  | 'airbagPhoto'
  | 'roofPhoto'
  | 'odometerPhoto'
  | 'chassisPhoto'
  | 'otherPhoto';

export type StandardPhotoChecklistCode =
  | 'license_plate'
  | 'airbag_steering'
  | 'panoramic_roof'
  | 'odometer_cluster'
  | 'chassis_vin'
  | 'other';

export interface StandardPhotoChecklistItemDef {
  key: StandardPhotoChecklistKey;
  code: StandardPhotoChecklistCode;
  titleKey: string;
  defaultTitle: string;
  descKey: string;
  defaultDesc: string;
  category: 'legal' | 'safety' | 'body' | 'mechanical';
  suggestedAngle: string;
}

/**
 * Single source of truth for the default inspection photo checklist items
 * shared between request configuration (InspectionPhotoChecklistTab) and
 * media upload (CompleteMediaReviewWizard).
 */
export const STANDARD_PHOTO_CHECKLIST_ITEMS: readonly StandardPhotoChecklistItemDef[] =
  [
    {
      key: 'licensePhoto',
      code: 'license_plate',
      titleKey: 'checklist.licenseTitle',
      defaultTitle: 'License Photo',
      descKey: 'checklist.licenseDesc',
      defaultDesc: 'Vehicle traffic license card (front and back validation)',
      category: 'legal',
      suggestedAngle: 'Front and back license card',
    },
    {
      key: 'airbagPhoto',
      code: 'airbag_steering',
      titleKey: 'checklist.airbagTitle',
      defaultTitle: 'Airbag Photo',
      descKey: 'checklist.airbagDesc',
      defaultDesc:
        'Steering wheel, passenger dash, and side curtain airbag integrity',
      category: 'safety',
      suggestedAngle: 'Driver seat & passenger dash viewpoint',
    },
    {
      key: 'roofPhoto',
      code: 'panoramic_roof',
      titleKey: 'checklist.roofTitle',
      defaultTitle: 'Roof Photo',
      descKey: 'checklist.roofDesc',
      defaultDesc:
        'Roof panel surface, paint thickness, and panoramic glass assessment',
      category: 'body',
      suggestedAngle: 'Overhead roof view',
    },
    {
      key: 'odometerPhoto',
      code: 'odometer_cluster',
      titleKey: 'checklist.odometerTitle',
      defaultTitle: 'Odometer Photo',
      descKey: 'checklist.odometerDesc',
      defaultDesc: 'Instrument cluster display showing verified kilometer reading',
      category: 'mechanical',
      suggestedAngle: 'Dashboard direct angle',
    },
    {
      key: 'chassisPhoto',
      code: 'chassis_vin',
      titleKey: 'checklist.chassisTitle',
      defaultTitle: 'Chassis Photo',
      descKey: 'checklist.chassisDesc',
      defaultDesc: 'Stamped VIN chassis number plate on metal frame',
      category: 'legal',
      suggestedAngle: 'Close-up with clear macro focus',
    },
    {
      key: 'otherPhoto',
      code: 'other',
      titleKey: 'checklist.otherTitle',
      defaultTitle: 'Other',
      descKey: 'checklist.otherDesc',
      defaultDesc: 'Any additional, optional, or supporting evidence photos',
      category: 'body',
      suggestedAngle: 'Clear contextual shot',
    },
  ] as const;

export const DEFAULT_STANDARD_PHOTO_STATE: Record<
  StandardPhotoChecklistKey,
  boolean
> = {
  licensePhoto: true,
  airbagPhoto: true,
  roofPhoto: true,
  odometerPhoto: true,
  chassisPhoto: true,
  otherPhoto: true,
};
