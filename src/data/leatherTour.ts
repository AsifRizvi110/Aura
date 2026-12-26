const stages: [string, string, string[]][] = [
  [
    "Leather & material selection",
    "Start with the product. A jacket needs enough drape for movement, a travel bag needs structure and a wallet must fold easily. Compare swatches in daylight and agree on a reference before cutting.",
    [
      "Hide type and grain",
      "Thickness and flexibility",
      "Colour and finish sample",
    ],
  ],
  [
    "Pattern development & sampling",
    "Translate the design into paper patterns with seam allowances and fold lines. Check a prototype for sleeve movement, bag capacity or card fit before approving the pattern.",
    [
      "Dimensions and tolerances",
      "Lining and pocket placement",
      "Sample approval",
    ],
  ],
  [
    "Cutting & panel matching",
    "Lay the patterns around scratches and loose grain. Keep the direction of stretch consistent and match the colour of adjacent panels, particularly the front of a jacket.",
    ["Surface inspection", "Paired panel matching", "Cut parts count"],
  ],
  [
    "Skiving & fold preparation",
    "Thin the underside of edges that will overlap. A wallet may have several layers at the pocket edge, while a bag handle needs more substance around its anchors.",
    ["Fold thickness", "Smooth transitions", "Strength at stress points"],
  ],
  [
    "Stitching & assembly",
    "Test the thread and needle on an offcut. Assemble pockets and linings before closing the main seams. Check that the stitch line follows each curve without pulling the surface.",
    [
      "Thread colour and stitch length",
      "Seam alignment",
      "Reinforced handle attachments",
    ],
  ],
  [
    "Branding & logo placement",
    "Compare a debossed impression, foil mark or sewn label on the selected leather. Test the die on an offcut because heat and pressure affect each finish differently.",
    [
      "Artwork size",
      "Position on the finished item",
      "Impression depth and clarity",
    ],
  ],
  [
    "Hardware & fastenings",
    "Match zippers, snaps, rivets and buckles to the approved finish. Add backing at high-load points and check that the fittings move freely without marking the leather.",
    ["Hardware finish", "Secure rivet seating", "Zipper and snap operation"],
  ],
  [
    "Edge finishing & shaping",
    "Choose a folded, painted or burnished edge to suit the leather. Smooth the edge between coats where needed and flex the finished piece to check for cracking.",
    [
      "Even edge coverage",
      "Clean corners and folds",
      "Shape and surface review",
    ],
  ],
  [
    "Quality inspection",
    "Compare the finished item with the approved sample. Measure jacket chest and sleeves, check the bag handles and lining, or test each wallet slot with a card.",
    [
      "Dimensions against specification",
      "Seams and fastenings",
      "Colour and logo match",
    ],
  ],
  [
    "Packing & dispatch",
    "Protect hardware from rubbing against the leather. Support the shape of bags, avoid sharp folds in jackets and separate wallets before checking carton labels against the order.",
    [
      "Surface protection",
      "Size and colour count",
      "Packing list and destination",
    ],
  ],
];
export const leatherSteps = stages.map(
  ([title, detailedDesc, highlights], i) => ({
    stepNumber: i + 1,
    title,
    detailedDesc,
    shortDesc: detailedDesc,
    highlights,
    imageUrl: "/images/leather-tour/" + (i + 1) + ".webp",
  }),
);
export const specifications: [number, string, string, string[]][] = [
  [
    1,
    "Leather selection",
    "Request swatches before deciding. The animal source, surface treatment and thickness all influence how the finished product feels.",
    [
      "Cowhide for structure or sheepskin for a softer drape",
      "Goatskin for a distinct grain and flexible panels",
      "Compare smooth, pebbled, suede and nubuck finishes",
    ],
  ],
  [
    11,
    "Jackets & apparel",
    "Use a well-fitting garment as the starting point. Supply finished measurements and describe the layers you expect to wear underneath.",
    [
      "Chest, shoulder, back length and sleeve measurements",
      "Lining weight, cuff style and collar shape",
      "Zipper length, pocket position and label artwork",
    ],
  ],
  [
    7,
    "Bags & travel goods",
    "Specify what the bag should carry. A laptop compartment needs internal clearance and padding, while a duffle needs a stable base and strong handle anchors.",
    [
      "Internal dimensions and pocket layout",
      "Strap drop and adjustment range",
      "Base support, lining and handle reinforcement",
    ],
  ],
  [
    8,
    "Wallets & small accessories",
    "Specify the number of cards and the dimensions of notes or passports. Review the thickness with the pockets filled before approving the design.",
    [
      "Card slot depth and spacing",
      "Fold clearance and lining thickness",
      "Painted, turned or burnished edges",
    ],
  ],
  [
    12,
    "Hardware & private labels",
    "Match metal finishes across the product. Send vector artwork and a placement reference so the sample can show the actual logo size and position.",
    [
      "Zippers, buckles, snaps and rivets",
      "Thread shade and lining colour",
      "Debossing, foil or a sewn label",
    ],
  ],
  [
    10,
    "Inspection & export packing",
    "Agree on a reference sample, measurement tolerances and packing instructions. Include the destination so freight and sample delivery can be quoted separately.",
    [
      "Inspection against the approved sample",
      "Protective wrap, dust bag or individual box",
      "Carton markings and packing list",
    ],
  ],
];
