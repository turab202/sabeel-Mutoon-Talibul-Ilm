export type RegistrationRecitalOption = {
  value: string;
  label: string;
  schedule: string;
};

export type RegistrationChoiceOption<Value extends string = string> = {
  value: Value;
  label: string;
};

export type RegistrationFieldConfig = {
  label: string;
  placeholder?: string;
  required: boolean;
};

export type RegistrationPrivacyConfig = {
  enabled: boolean;
  title: string;
  text: string;
  checkbox: string;
};

export type RegistrationCommitmentsConfig = {
  enabled: boolean;
  title: string;
  commitments: string[];
  checkbox: string;
};

export type RegistrationFormConfiguration = {
  registrationLabel: string;
  submitLabel: string;
  personalDetailsTitle: string;
  cohortRecitalTitle: string;
  studyReadinessTitle: string;
  minimumAge: number;
  maximumAge: number;
  timeZoneOptions: RegistrationChoiceOption[];
  genderOptions: RegistrationChoiceOption<'female' | 'male'>[];
  arabicReadingOptions: RegistrationChoiceOption<
    'fluent_with_harakaat' | 'intermediate' | 'beginner'
  >[];
  weeklyCommitmentOptions: RegistrationChoiceOption[];
  supervisionLabel: string;
  supervisionFallback: string;
  lessonsLabel: string;
  lessonsText: string;
  textsLabel: string;
  textsFallback: string[];
  recitalLabel: string;
  recitalOptions: RegistrationRecitalOption[];
  commitmentsTitle: string;
  commitments: string[];
  commitmentsCheckbox: string;
  commitmentsEnabled: boolean;
  privacyTitle: string;
  privacyText: string;
  privacyCheckbox: string;
  privacyEnabled: boolean;
  fields: {
    fullName: RegistrationFieldConfig;
    email: RegistrationFieldConfig;
    age: RegistrationFieldConfig;
    phone: RegistrationFieldConfig;
    country: RegistrationFieldConfig;
    nationality: RegistrationFieldConfig;
    timeZone: RegistrationFieldConfig;
    batch: RegistrationFieldConfig;
    gender: RegistrationFieldConfig;
    recitalGroup: RegistrationFieldConfig;
    arabicReadingLevel: RegistrationFieldConfig;
    weeklyCommitment: RegistrationFieldConfig;
    motivation: RegistrationFieldConfig;
    priorMutoonExperience: RegistrationFieldConfig;
  };
};

export const DEFAULT_REGISTRATION_CONFIGURATION: RegistrationFormConfiguration = {
  registrationLabel: 'Registration Open',
  submitLabel: 'Submit Application',
  personalDetailsTitle: 'Personal Details',
  cohortRecitalTitle: 'Cohort & Recital Preference',
  studyReadinessTitle: 'Study Readiness',
  minimumAge: 10,
  maximumAge: 99,
  timeZoneOptions: [
    { value: 'Asia/Karachi (PKT UTC+5)', label: 'Asia/Karachi (PKT UTC+5)' },
    { value: 'Asia/Riyadh (UTC+3)', label: 'Asia/Riyadh (UTC+3)' },
    { value: 'Europe/London (UTC+0)', label: 'Europe/London (UTC+0)' },
    { value: 'America/New_York (UTC-5)', label: 'America/New_York (UTC-5)' },
    { value: 'America/Toronto (UTC-5)', label: 'America/Toronto (UTC-5)' },
    { value: 'Asia/Kuala_Lumpur (UTC+8)', label: 'Asia/Kuala_Lumpur (UTC+8)' },
  ],
  genderOptions: [
    { value: 'female', label: 'Female' },
    { value: 'male', label: 'Male' },
  ],
  arabicReadingOptions: [
    { value: 'fluent_with_harakaat', label: 'Fluent reading Arabic text with Harakaat' },
    { value: 'intermediate', label: 'Moderate reading pace with Harakaat' },
    { value: 'beginner', label: 'Developing foundational Arabic reading' },
  ],
  weeklyCommitmentOptions: [
    { value: '4–5 hours / week', label: '4–5 hours / week' },
    { value: '5–7 hours / week', label: '5–7 hours / week' },
    { value: '7+ hours / week', label: '7+ hours / week' },
  ],
  supervisionLabel: 'Program Supervision',
  supervisionFallback: 'Ustadha Umm Hudhayfah & Ustadha Umm Abdullah',
  lessonsLabel: 'Explanations & Lessons',
  lessonsText: "Recorded lectures of Shaykh Sa'eed Hassan. With question opportunities & written Sharh of Shaykh Salih Al-Fawzan",
  textsLabel: "Texts You'll Cover",
  textsFallback: [
    'Nawaaqid Al-Islam — Nullifiers of Islam',
    "Al-Qawaa'id Al-Arba' — Four Fundamental Principles",
    'Al-Usool Ath-Thalaathah — Three Fundamental Principles',
    "Al-Arba'een An-Nawawiyyah — 40 Ahadith of Imam An-Nawawi",
  ],
  recitalLabel: 'Weekly Live Recitals',
  recitalOptions: [
    { value: 'group_1', label: 'Group 1', schedule: '8:30 PM Pakistan Time (PKT) every Saturday' },
    { value: 'group_2', label: 'Group 2', schedule: '8:00 AM Pakistan Time (PKT) every Saturday' },
    { value: 'group_3', label: 'Group 3', schedule: '2:00 PM Pakistan Time (PKT) every Sunday' },
  ],
  commitmentsTitle: 'Program Commitments',
  commitments: [
    'Attend the weekly live recital sessions regularly',
    'Complete daily Thathbeet (review) assignments',
    'Submit weekly Thathbeet recordings on time',
    'Participate in module examinations',
    'Maintain respectful conduct in all program spaces',
    'Notify the teacher in advance of any planned absence',
  ],
  commitmentsCheckbox: 'I have read and agree to these program expectations.',
  commitmentsEnabled: true,
  privacyTitle: 'Recording Privacy & Amanah Precautions',
  privacyText: 'All recitation recordings are shared only within this program for educational review. They are not to be distributed, published, or shared outside the program without explicit written permission.',
  privacyCheckbox: 'I agree to these recording privacy and amanah precautions.',
  privacyEnabled: true,
  fields: {
    fullName: { label: 'Full Name', placeholder: 'Your full name', required: true },
    email: { label: 'Email Address', placeholder: 'name@example.com', required: true },
    age: { label: 'Age', placeholder: 'e.g. 24', required: true },
    phone: { label: 'Phone Number (including country code)', placeholder: '+92 300 1234567', required: true },
    country: { label: 'Country of Residence', placeholder: 'e.g. Pakistan, United Kingdom', required: true },
    nationality: { label: 'Nationality', placeholder: 'e.g. Pakistani, British', required: true },
    timeZone: { label: 'Local Time Zone', required: false },
    batch: { label: 'Open Cohort(s) Accepting Registrations', required: true },
    gender: { label: 'Gender', required: true },
    recitalGroup: { label: 'Choose Your Group for the Weekly Live Recitals', required: true },
    arabicReadingLevel: { label: 'Arabic Reading Fluency', required: true },
    weeklyCommitment: { label: 'Weekly Study Availability', required: true },
    motivation: { label: 'Why do you want to memorize?', placeholder: 'Share briefly what has motivated you to join this program...', required: true },
    priorMutoonExperience: { label: 'Prior Mutoon or Islamic Study Background (Optional)', placeholder: 'e.g. studied Al-Usool Ath-Thalaathah independently', required: false },
  },
};

function mergeField(defaultField: RegistrationFieldConfig, value: unknown): RegistrationFieldConfig {
  if (!value || typeof value !== 'object') return defaultField;
  const input = value as Record<string, unknown>;
  return {
    label: typeof input.label === 'string' && input.label.trim() ? input.label.trim() : defaultField.label,
    placeholder: typeof input.placeholder === 'string' ? input.placeholder : defaultField.placeholder,
    required: typeof input.required === 'boolean' ? input.required : defaultField.required,
  };
}

export function mergeRegistrationConfiguration(value: unknown): RegistrationFormConfiguration {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const fields = input.fields && typeof input.fields === 'object'
    ? input.fields as Record<string, unknown>
    : {};
  const recitalOptions = Array.isArray(input.recitalOptions)
    ? input.recitalOptions.filter((option): option is RegistrationRecitalOption =>
        !!option && typeof option === 'object'
        && typeof (option as RegistrationRecitalOption).value === 'string'
        && typeof (option as RegistrationRecitalOption).label === 'string'
        && typeof (option as RegistrationRecitalOption).schedule === 'string')
    : DEFAULT_REGISTRATION_CONFIGURATION.recitalOptions;
  const textsFallback = Array.isArray(input.textsFallback)
    ? input.textsFallback.filter((text): text is string => typeof text === 'string')
    : DEFAULT_REGISTRATION_CONFIGURATION.textsFallback;
  const commitments = Array.isArray(input.commitments)
    ? input.commitments.filter((text): text is string => typeof text === 'string')
    : DEFAULT_REGISTRATION_CONFIGURATION.commitments;
  const mergeChoices = <T extends string>(
    candidate: unknown,
    defaults: RegistrationChoiceOption<T>[],
    allowedValues?: readonly T[],
  ): RegistrationChoiceOption<T>[] => {
    if (!Array.isArray(candidate)) return defaults;
    const options = candidate.filter(
      (option): option is RegistrationChoiceOption<T> =>
        !!option &&
        typeof option === 'object' &&
        typeof (option as RegistrationChoiceOption).value === 'string' &&
        typeof (option as RegistrationChoiceOption).label === 'string' &&
        (option as RegistrationChoiceOption).value.trim().length > 0 &&
        (option as RegistrationChoiceOption).label.trim().length > 0 &&
        (!allowedValues ||
          allowedValues.includes((option as RegistrationChoiceOption<T>).value)),
    );
    return options.length > 0 ? options : defaults;
  };
  const allowedGenderValues = ['female', 'male'] as const;
  const allowedArabicReadingValues = [
    'fluent_with_harakaat',
    'intermediate',
    'beginner',
  ] as const;
  const minimumAge =
    typeof input.minimumAge === 'number' && Number.isInteger(input.minimumAge) && input.minimumAge > 0
      ? input.minimumAge
      : DEFAULT_REGISTRATION_CONFIGURATION.minimumAge;
  const maximumAge =
    typeof input.maximumAge === 'number' &&
    Number.isInteger(input.maximumAge) &&
    input.maximumAge >= minimumAge
      ? input.maximumAge
      : Math.max(DEFAULT_REGISTRATION_CONFIGURATION.maximumAge, minimumAge);
  const genderOptions = mergeChoices(
    input.genderOptions,
    DEFAULT_REGISTRATION_CONFIGURATION.genderOptions,
    allowedGenderValues,
  );
  const completeGenderOptions =
    allowedGenderValues.every((value) =>
      genderOptions.some((option) => option.value === value),
    )
      ? genderOptions
      : DEFAULT_REGISTRATION_CONFIGURATION.genderOptions;

  return {
    registrationLabel: typeof input.registrationLabel === 'string' ? input.registrationLabel : DEFAULT_REGISTRATION_CONFIGURATION.registrationLabel,
    submitLabel: typeof input.submitLabel === 'string' ? input.submitLabel : DEFAULT_REGISTRATION_CONFIGURATION.submitLabel,
    personalDetailsTitle: typeof input.personalDetailsTitle === 'string' ? input.personalDetailsTitle : DEFAULT_REGISTRATION_CONFIGURATION.personalDetailsTitle,
    cohortRecitalTitle: typeof input.cohortRecitalTitle === 'string' ? input.cohortRecitalTitle : DEFAULT_REGISTRATION_CONFIGURATION.cohortRecitalTitle,
    studyReadinessTitle: typeof input.studyReadinessTitle === 'string' ? input.studyReadinessTitle : DEFAULT_REGISTRATION_CONFIGURATION.studyReadinessTitle,
    minimumAge,
    maximumAge,
    timeZoneOptions: mergeChoices(input.timeZoneOptions, DEFAULT_REGISTRATION_CONFIGURATION.timeZoneOptions),
    genderOptions: completeGenderOptions,
    arabicReadingOptions: mergeChoices(
      input.arabicReadingOptions,
      DEFAULT_REGISTRATION_CONFIGURATION.arabicReadingOptions,
      allowedArabicReadingValues,
    ),
    weeklyCommitmentOptions: mergeChoices(
      input.weeklyCommitmentOptions,
      DEFAULT_REGISTRATION_CONFIGURATION.weeklyCommitmentOptions,
    ),
    supervisionLabel: typeof input.supervisionLabel === 'string' ? input.supervisionLabel : DEFAULT_REGISTRATION_CONFIGURATION.supervisionLabel,
    supervisionFallback: typeof input.supervisionFallback === 'string' ? input.supervisionFallback : DEFAULT_REGISTRATION_CONFIGURATION.supervisionFallback,
    lessonsLabel: typeof input.lessonsLabel === 'string' ? input.lessonsLabel : DEFAULT_REGISTRATION_CONFIGURATION.lessonsLabel,
    lessonsText: typeof input.lessonsText === 'string' ? input.lessonsText : DEFAULT_REGISTRATION_CONFIGURATION.lessonsText,
    textsLabel: typeof input.textsLabel === 'string' ? input.textsLabel : DEFAULT_REGISTRATION_CONFIGURATION.textsLabel,
    textsFallback,
    recitalLabel: typeof input.recitalLabel === 'string' ? input.recitalLabel : DEFAULT_REGISTRATION_CONFIGURATION.recitalLabel,
    recitalOptions,
    commitmentsTitle: typeof input.commitmentsTitle === 'string' ? input.commitmentsTitle : DEFAULT_REGISTRATION_CONFIGURATION.commitmentsTitle,
    commitments,
    commitmentsCheckbox: typeof input.commitmentsCheckbox === 'string' ? input.commitmentsCheckbox : DEFAULT_REGISTRATION_CONFIGURATION.commitmentsCheckbox,
    commitmentsEnabled: typeof input.commitmentsEnabled === 'boolean' ? input.commitmentsEnabled : DEFAULT_REGISTRATION_CONFIGURATION.commitmentsEnabled,
    privacyTitle: typeof input.privacyTitle === 'string' ? input.privacyTitle : DEFAULT_REGISTRATION_CONFIGURATION.privacyTitle,
    privacyText: typeof input.privacyText === 'string' ? input.privacyText : DEFAULT_REGISTRATION_CONFIGURATION.privacyText,
    privacyCheckbox: typeof input.privacyCheckbox === 'string' ? input.privacyCheckbox : DEFAULT_REGISTRATION_CONFIGURATION.privacyCheckbox,
    privacyEnabled: typeof input.privacyEnabled === 'boolean' ? input.privacyEnabled : DEFAULT_REGISTRATION_CONFIGURATION.privacyEnabled,
    fields: {
      fullName: { ...mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.fullName, fields.fullName), required: true },
      email: { ...mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.email, fields.email), required: true },
      age: mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.age, fields.age),
      phone: { ...mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.phone, fields.phone), required: true },
      country: mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.country, fields.country),
      nationality: mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.nationality, fields.nationality),
      timeZone: mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.timeZone, fields.timeZone),
      batch: { ...mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.batch, fields.batch), required: true },
      gender: { ...mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.gender, fields.gender), required: true },
      recitalGroup: { ...mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.recitalGroup, fields.recitalGroup), required: true },
      arabicReadingLevel: mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.arabicReadingLevel, fields.arabicReadingLevel),
      weeklyCommitment: mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.weeklyCommitment, fields.weeklyCommitment),
      motivation: mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.motivation, fields.motivation),
      priorMutoonExperience: mergeField(DEFAULT_REGISTRATION_CONFIGURATION.fields.priorMutoonExperience, fields.priorMutoonExperience),
    },
  };
}

export type OnboardingFieldConfig = {
  enabled: boolean;
  label: string;
  placeholder?: string;
  hint?: string;
};

export type OnboardingFormConfiguration = {
  welcomeMessage: string;
  instructions: string;
  showPhoneField: boolean;
  showStudentIdField: boolean;
  studentIdLabel: string;
  studentIdPlaceholder: string;
  studentIdHint: string;
  fields?: {
    fullName?: OnboardingFieldConfig;
    email?: OnboardingFieldConfig;
    phone?: OnboardingFieldConfig;
    batch?: OnboardingFieldConfig;
    timeZone?: OnboardingFieldConfig;
    studentId?: OnboardingFieldConfig;
  };
};

export const DEFAULT_ONBOARDING_FIELDS: Required<NonNullable<OnboardingFormConfiguration['fields']>> = {
  fullName: { enabled: true, label: 'Full Name', placeholder: 'Your full name' },
  email: { enabled: true, label: 'Email Address', placeholder: 'name@example.com' },
  phone: { enabled: true, label: 'WhatsApp Number (including country code)', placeholder: '+92 300 1234567' },
  batch: { enabled: true, label: 'Your Current Batch' },
  timeZone: { enabled: true, label: 'Local Time Zone' },
  studentId: { enabled: false, label: 'Student Reference', placeholder: 'e.g. SN-B04-001', hint: 'Optional: enter your student reference if you have one.' },
};

export const DEFAULT_ONBOARDING_CONFIGURATION: OnboardingFormConfiguration = {
  welcomeMessage: 'As-salamu alaykum! Please fill in your details to register on the Sabeelun Najaah platform and connect your account to your existing batch.',
  instructions: 'If you are already enrolled in Sabeelun Najaah through WhatsApp, use this form to create your SABEEL account. Select the batch you are currently in.',
  showPhoneField: true,
  showStudentIdField: false,
  studentIdLabel: 'Student Reference',
  studentIdPlaceholder: 'e.g. SN-B04-001',
  studentIdHint: 'Optional: enter your student reference if you have one.',
  fields: DEFAULT_ONBOARDING_FIELDS,
};

export function validateRegistrationConfiguration(value: unknown): RegistrationFormConfiguration {
  if (value === undefined) return DEFAULT_REGISTRATION_CONFIGURATION;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('configuration must be an object');
  }
  const config = mergeRegistrationConfiguration(value);
  if (config.recitalOptions.length === 0) {
    throw new Error('At least one recital option is required');
  }
  return config;
}
