export interface PolicySection {
  heading: string;
  body: string[];
}

export interface PolicyContent {
  slug: string;
  title: string;
  eyebrow: string;
  introduction: string;
  sections: PolicySection[];
}

export const POLICIES: PolicyContent[] = [
  {
    slug: 'shipping',
    title: 'Shipping & delivery',
    eyebrow: 'Customer care',
    introduction:
      'Every order is wrapped by hand and dispatched from our Lagos atelier. Delivery timelines below are estimates and exclude weekends and public holidays.',
    sections: [
      {
        heading: 'Lagos',
        body: [
          'Complimentary delivery on orders over ₦250,000. Orders below this are delivered for ₦3,500.',
          'Orders placed before 12:00 WAT are usually delivered within 1–2 working days.',
        ],
      },
      {
        heading: 'Rest of Nigeria',
        body: [
          'Delivery within 2–5 working days via our tracked courier partners.',
          'Shipping is calculated at checkout based on the delivery address and order value.',
        ],
      },
      {
        heading: 'International',
        body: [
          'We currently ship within Nigeria. For international enquiries, write to us and we will arrange a quote.',
        ],
      },
      {
        heading: 'Tracking',
        body: [
          'You will receive a tracking number by email once your order leaves the atelier. You can also track an order on our order tracking page using your order number and email.',
        ],
      },
    ],
  },
  {
    slug: 'returns',
    title: 'Returns & refunds',
    eyebrow: 'Customer care',
    introduction:
      'We want you to keep your bag for a long time — which starts with making sure it is the right one.',
    sections: [
      {
        heading: '14-day returns',
        body: [
          'Unused pieces in their original packaging may be returned within 14 days of delivery.',
          'Pieces must be unworn, with tags attached and no marks, creases or odours.',
        ],
      },
      {
        heading: 'How to start a return',
        body: [
          'Email orders@omahabags.com with your order number and reason for return. We will send return instructions within two working days.',
          'Return shipping is the customer’s responsibility unless the item arrived damaged or incorrect.',
        ],
      },
      {
        heading: 'Refunds',
        body: [
          'Refunds are processed to the original payment method within 5–10 working days of the returned piece passing inspection.',
          'We will confirm the refund by email once it is issued.',
        ],
      },
      {
        heading: 'Exchanges',
        body: [
          'If you would like a different colour or size, let us know in your return email and we will reserve it where possible.',
        ],
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy policy',
    eyebrow: 'Legal',
    introduction:
      'This policy explains what we collect when you shop with us, why we collect it, and the choices you have.',
    sections: [
      {
        heading: 'What we collect',
        body: [
          'Contact details you give us (name, email, phone), delivery addresses, and order history.',
          'Payment information is handled by Paystack. We never see or store your full card details.',
        ],
      },
      {
        heading: 'How we use it',
        body: [
          'To process orders, arrange delivery, provide support, and — only if you opt in — to send occasional newsletters.',
          'We do not sell your personal data.',
        ],
      },
      {
        heading: 'Your choices',
        body: [
          'You can request access to, correction of, or deletion of your personal data by emailing hello@omahabags.com.',
          'You can unsubscribe from our newsletter at any time using the link in the footer of every email.',
        ],
      },
    ],
  },
  {
    slug: 'terms',
    title: 'Terms & conditions',
    eyebrow: 'Legal',
    introduction:
      'These terms govern your use of this website and any order placed through it. By shopping with us you agree to them.',
    sections: [
      {
        heading: 'Orders',
        body: [
          'An order is confirmed when payment is verified and you receive an email from us. Prices are shown in Nigerian Naira and include applicable taxes unless stated otherwise.',
          'We reserve the right to decline or cancel an order where stock or pricing errors occur, with a full refund.',
        ],
      },
      {
        heading: 'Product information',
        body: [
          'Our pieces are made from natural materials. Variations in grain, tone and weave are characteristics of the material, not defects.',
          'We photograph products as accurately as possible, but screens vary.',
        ],
      },
      {
        heading: 'Intellectual property',
        body: [
          'All imagery, text and designs on this site belong to Omaha Atelier Ltd. and may not be reproduced without permission.',
        ],
      },
      {
        heading: 'Contact',
        body: ['Questions about these terms can be sent to hello@omahabags.com.'],
      },
    ],
  },
  {
    slug: 'faq',
    title: 'Frequently asked questions',
    eyebrow: 'Help',
    introduction: 'A few things customers ask us most often. If your question is not here, write to us.',
    sections: [
      {
        heading: 'How do I know which size bag to choose?',
        body: [
          'Every product page lists dimensions in centimetres. As a guide, our totes fit a 14-inch laptop, while our crossbody pieces are sized for a phone, wallet and keys.',
        ],
      },
      {
        heading: 'Are the bags real leather?',
        body: [
          'Most pieces are made from full-grain or vegetable-tanned leather. The material for each bag is listed in its specifications. Canvas and raffia pieces are noted as such.',
        ],
      },
      {
        heading: 'How should I care for my bag?',
        body: [
          'Keep leather away from prolonged water exposure, store in the dust bag provided, and condition twice a year with a neutral leather balm.',
        ],
      },
      {
        heading: 'Can I pay on delivery?',
        body: [
          'Currently we accept card payments through Paystack at checkout. If you would prefer a bank transfer, contact us before ordering.',
        ],
      },
      {
        heading: 'Do you offer repairs?',
        body: [
          'Yes. We repair our leather pieces for the life of the bag. Email orders@omahabags.com with photographs and we will advise.',
        ],
      },
    ],
  },
];

export const ABOUT_STORY = {
  eyebrow: 'Our story',
  title: 'A quiet atelier in Lagos.',
  paragraphs: [
    'OMAHA began in 2019 with a single tote, a cutting table and a stubborn belief that a bag should improve with age. We work in small batches from a studio in Ikoyi, cutting around the marks and variations in each hide rather than through them.',
    'Our leather comes from tanneries we visit ourselves. Our hardware is solid brass, chosen because it ages honestly. Our pieces are saddle-stitched by hand at every stress point, which means they can be repaired rather than replaced.',
    'We release two small collections a year. Nothing is designed to be replaced next season.',
  ],
  values: [
    { title: 'Small batches', body: 'We make what we can finish by hand — never more.' },
    { title: 'Materials first', body: 'Full-grain leather, waxed canvas, natural raffia, solid brass.' },
    { title: 'Built to repair', body: 'Stitched so seams can be opened, mended and closed again.' },
  ],
};
