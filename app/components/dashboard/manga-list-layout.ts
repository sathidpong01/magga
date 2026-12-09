// Utility columns stay fixed. A bounded title share leaves the remaining width
// to tags; CSS calc percentages on table col elements are treated as auto.
export const mangaColumnWidths = [
  52,
  80,
  "22%",
  100,
  undefined,
  128,
  140,
  160,
] as const;

export const mangaSorts = [
  { value: "", label: "ล่าสุด" },
  { value: "title", label: "ชื่อเรื่อง" },
  { value: "views", label: "ยอดอ่าน" },
];

export const mangaStatuses = [
  { value: "", label: "ทั้งหมด" },
  { value: "published", label: "เผยแพร่" },
  { value: "scheduled", label: "ตั้งเวลาแล้ว" },
  { value: "hidden", label: "ซ่อน / ฉบับร่าง" },
];
