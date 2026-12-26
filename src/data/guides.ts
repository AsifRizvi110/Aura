import {markets} from './markets'
export const guides: Record<string,{title:string,body:string[][]}> = {
  ...markets,
  "compare-wholesale-cap-quotes": {
    "title": "How to Compare Wholesale Cap Quotes",
    "body": [
      [
        "Use one specification",
        "Send every supplier the same artwork, dimensions, construction reference and quantity split. If one price assumes stock fabric and another assumes a custom colour, record that difference before comparing totals."
      ],
      [
        "Separate one-time costs",
        "Ask each supplier to identify sample charges, artwork preparation, decoration setup and packing costs. Mark whether each charge applies once, per design or per unit. Confirm the currency and how long the quote remains valid."
      ],
      [
        "Compare delivery on equal terms",
        "A price for collection and a price for delivery to your warehouse cover different work. Record the named place and responsibility for freight, import clearance, taxes and duties. Ask for a written clarification wherever a line is blank."
      ],
      [
        "Check what restarts the clock",
        "Ask when production timing begins and what happens after an artwork revision. Record sample approval and dispatch separately from the delivery estimate. Choose a quote only after the team knows the expected total and who owns each outstanding decision."
      ]
    ]
  },
  "private-label-cap-order-brief": {
    "title": "How to Write a Private Label Cap Order Brief",
    "body": [
      [
        "Start with the use case",
        "A retail collection and an event giveaway can carry the same logo but need different specifications. Tell the supplier who will wear the cap, where it will be used and whether it needs to match an existing garment. Send reference photographs and explain which features matter."
      ],
      [
        "Separate the quantities",
        "Write one line for each style and colour. An inquiry for 300 caps leaves room for misunderstanding if you actually want three designs in two colours. Ask whether minimums apply to the whole order or to each variation. This example describes a buyer brief and does not set a factory minimum."
      ],
      [
        "Make artwork measurable",
        "For each decoration, give its position, intended width and file version. Mark measurements on a front or side view. Identify which colours must match a reference and which can be proposed by the supplier."
      ],
      [
        "End with a decision date",
        "Give the delivery destination and the date you need the goods in hand. Ask the supplier to list any assumptions and exclusions in the reply. Keep the approved brief with the sample so that production is checked against the same version."
      ]
    ]
  }
}