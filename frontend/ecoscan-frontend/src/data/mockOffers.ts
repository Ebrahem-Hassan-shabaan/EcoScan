export interface Offer {
  id: string;
  partner: string;
  title: string;
  description: string;
  promoCode: string;
  coinCost: number;
  icon: string;
  instructions: string;
}

export const MOCK_OFFERS: Offer[] = [
  {
    id: "etisalate",
    partner: "Etisalate",
    title: "20% off Data Bundle",
    description: "Get 20% off any data bundle for a month",
    promoCode: "ECO_ETI20",
    coinCost: 50,
    icon: "wifi",
    instructions: "Show this code at any Etisalate branch when purchasing a data bundle.",
  },
  {
    id: "abuouf",
    partner: "Abuouf",
    title: "Free Juice Pack",
    description: "Get 1 free pack of any 3 juice bottles",
    promoCode: "ABUOUF3",
    coinCost: 30,
    icon: "water",
    instructions: "Show this code at checkout when buying any 3 juice bottles at Abuouf.",
  },
  {
    id: "tbs",
    partner: "The Body Shop",
    title: "15% off Natural Products",
    description: "Save 15% on all natural product lines",
    promoCode: "TBS_GREEN15",
    coinCost: 75,
    icon: "rose",
    instructions: "Present this code at The Body Shop counter to get 15% off natural products.",
  },
  {
    id: "seoudi",
    partner: "Seoudi Market",
    title: "25 EGP Discount",
    description: "Save 25 EGP on purchases over 200 EGP",
    promoCode: "SEOUDI25",
    coinCost: 40,
    icon: "cart",
    instructions: "Use this code at Seoudi Market checkout for purchases over 200 EGP.",
  },
  {
    id: "cilantro",
    partner: "Cilantro",
    title: "BOGO Specialty Drink",
    description: "Buy 1 specialty drink, get 1 free",
    promoCode: "CILANTROB1G1",
    coinCost: 35,
    icon: "cafe",
    instructions: "Show this code when ordering any specialty drink at Cilantro to get the second one free.",
  },
];
