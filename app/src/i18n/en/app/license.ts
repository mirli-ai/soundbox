import { area } from "../../messages";

/** A model's licence, as a small badge and as a box with a link (components/license-badge.tsx). */
export const licenseText = area("license", {
  /** The badge, by what the licence allows. `short` is seen in tight space; `label` is its tooltip and is read aloud. */
  yes: { label: "Commercial OK", short: "Commercial OK" },
  conditional: { label: "Commercial: conditional", short: "Conditional" },
  no: { label: "Non-commercial only", short: "Non-commercial" },
  /** In the box that opens from a conditional badge, over the licence's own conditions. */
  conditionalAbout: "You can use this commercially if you meet the licence's conditions.",
  /** Link to the licence's own page. */
  read: "Read the licence",
});
