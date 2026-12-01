export const paraphraseServices = [
  {
    id: "turnitin",
    label: "Parafrase Plagiarisme",
    description: "Fokus mengurangi kemiripan tulisan.",
  },
  {
    id: "ai",
    label: "Parafrase AI",
    description: "Bantu tulisan terasa lebih natural.",
  },
  {
    id: "combined",
    label: "Parafrase Plagiarisme & AI",
    description: "Dua kebutuhan dalam satu pesanan.",
  },
] as const
export const turnaroundOptions = [
  { id: "relaxed", label: "Santai Aja", duration: ">48 Jam" },
  { id: "regular", label: "Gaskeun", duration: "24–48 Jam" },
  { id: "urgent", label: "Kejar Deadline", duration: "<24 Jam" },
] as const
