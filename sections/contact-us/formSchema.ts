import * as yup from 'yup'

/** Topics on the contact form (sent as the email subject so the team can triage). */
export const CONTACT_TOPICS = ["General question", "Payments & refunds", "Listings & inspections", "RentKeepa", "My account", "Partnerships", "Press"] as const;

export const contactFormSchema = yup.object({
    name: yup.string().trim().required('Name is required'),
    message: yup.string().trim().min(10, 'Please tell us a little more (at least 10 characters)').max(5000, 'Please keep it under 5,000 characters').required('Your message is required'),
    topic: yup.string().oneOf([...CONTACT_TOPICS]).required(),
    email: yup.string().email('Invalid email format').required('Email is required'),
    desiredDate: yup.string().optional(),
    desiredTime: yup.string().optional(),
    phone: yup.string().trim().max(30, 'That number looks too long').optional().test('callback-phone', 'Add a phone number so we can call you back', function (v) {
        const { desiredDate, desiredTime } = this.parent as { desiredDate?: string; desiredTime?: string };
        return !(desiredDate || desiredTime) || !!v;
    }),
});


export const waitListFormSchema = yup.object({
    name: yup.string().required('Name is required'),
    phone: yup.string().required('Phone number is required'),
    message: yup.string().optional(),
    email: yup.string().email('Invalid email format').required('Email is required'),
    state: yup.string().trim().nullable(),
    lga: yup.string().trim().nullable(),
    city: yup.string().trim().nullable(),
    iAm: yup
  .string()
  .required("Please select who you are"),
    interest: yup
  .array()
  .of(yup.string().required())
  .min(1, "Select at least one area of interest")
  .required(),
    location: yup
        .object({
          type: yup.string().oneOf(["Point"]).nullable(),
          coordinates: yup
            .array()
            .of(yup.number())
            .test(
              "valid-coords",
              "Must have [longitude, latitude]",
              (val) => !val || val.length === 0 || val.length === 2
            )
            .nullable(),
        })
        .nullable(),
});